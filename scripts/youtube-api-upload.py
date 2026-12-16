#!/usr/bin/env python3
"""Upload a video to YouTube as Unlisted with the YouTube Data API v3.

This is a Python 3 uploader modeled on Google's official open-source sample
(youtube/api-samples, python/upload_video.py). The upstream Python sample is
still Python 2 syntax, so this version ports it to Python 3 and the current
google-auth-oauthlib API.

Project rules enforced in code:
- privacyStatus is always "unlisted".
- selfDeclaredMadeForKids is always false ("No, it's not made for kids").
- OAuth scope is limited to https://www.googleapis.com/auth/youtube.upload.
- OAuth client secrets and tokens live under .secrets/ (gitignored).
"""

import argparse
import os
import random
import sys
import time
import webbrowser

try:
    import google.oauth2.credentials
    import google_auth_oauthlib.flow
    import httplib2
    from google.auth.transport.requests import Request
    from googleapiclient.discovery import build
    from googleapiclient.errors import HttpError
    from googleapiclient.http import MediaFileUpload
except ImportError as exc:  # pragma: no cover - depends on local install
    sys.exit(
        "Missing Google API packages ({}). Install them with:\n"
        "  pip3 install --user --break-system-packages google-api-python-client "
        "google-auth-oauthlib google-auth-httplib2".format(exc)
    )

SCOPES = ["https://www.googleapis.com/auth/youtube.upload"]
API_SERVICE_NAME = "youtube"
API_VERSION = "v3"

PRIVACY_STATUS = "unlisted"
MADE_FOR_KIDS = False

MAX_RETRIES = 8
RETRIABLE_STATUS_CODES = {500, 502, 503, 504}
RETRIABLE_EXCEPTIONS = (httplib2.HttpLib2Error, OSError, TimeoutError)
CHUNK_SIZE = 8 * 1024 * 1024

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_CLIENT_SECRETS = os.path.join(ROOT, ".secrets", "client_secret.json")
DEFAULT_TOKEN_FILE = os.path.join(ROOT, ".secrets", "youtube-token.json")


def fail(message):
    raise SystemExit(message)


def validate(args):
    if not os.path.isfile(args.file):
        fail("Video file not found: {}".format(args.file))
    if os.path.getsize(args.file) == 0:
        fail("Video file is empty: {}".format(args.file))
    if args.thumbnail:
        if not os.path.isfile(args.thumbnail):
            fail("Thumbnail file not found: {}".format(args.thumbnail))
        extension = os.path.splitext(args.thumbnail)[1].lower()
        if extension not in (".jpg", ".jpeg", ".png"):
            fail("Thumbnail must be a .jpg, .jpeg, or .png file: {}".format(args.thumbnail))
        thumb_size = os.path.getsize(args.thumbnail)
        if thumb_size == 0:
            fail("Thumbnail file is empty: {}".format(args.thumbnail))
        if thumb_size >= 2 * 1024 * 1024:
            fail(
                "Thumbnail is {:.2f} MB. YouTube requires custom thumbnails under 2 MB.".format(
                    thumb_size / (1024 * 1024)
                )
            )
    if not args.title.strip():
        fail("Title must not be empty.")
    if len(args.title) > 100:
        fail("Title is {} characters. YouTube allows at most 100.".format(len(args.title)))
    if len(args.description) > 5000:
        fail("Description is {} characters. YouTube allows at most 5000.".format(len(args.description)))
    for label, text in (("title", args.title), ("description", args.description)):
        if "\u2014" in text:
            fail(
                "The {} contains an em dash. Project rule: no em dash in public copy. "
                "Use a colon, comma, or hyphen instead.".format(label)
            )


def can_open_browser():
    """Return True only when a local browser can be launched.

    Headless servers and cloud workspaces print the sign-in URL instead.
    Set YOUTUBE_NO_BROWSER=1 to force URL-only mode on a desktop.
    """
    if os.environ.get("YOUTUBE_NO_BROWSER") == "1":
        return False
    if sys.platform.startswith("linux") and not (
        os.environ.get("DISPLAY") or os.environ.get("WAYLAND_DISPLAY")
    ):
        return False
    try:
        webbrowser.get()
        return True
    except webbrowser.Error:
        return False


def get_authenticated_service(client_secrets, token_file):
    credentials = None
    if os.path.exists(token_file):
        try:
            credentials = google.oauth2.credentials.Credentials.from_authorized_user_file(
                token_file, SCOPES
            )
        except ValueError:
            credentials = None

    if credentials and credentials.valid:
        pass
    elif credentials and credentials.expired and credentials.refresh_token:
        credentials.refresh(Request())
    else:
        if not os.path.exists(client_secrets):
            fail(
                "OAuth client secrets not found at {}.\n"
                "Create a Desktop app OAuth client in Google Cloud (with the YouTube Data API v3 "
                "enabled), download the JSON, and save it there. Override the path with "
                "--client-secrets or YOUTUBE_CLIENT_SECRETS.".format(client_secrets)
            )
        flow = google_auth_oauthlib.flow.InstalledAppFlow.from_client_secrets_file(
            client_secrets, SCOPES
        )
        credentials = flow.run_local_server(
            port=0,
            access_type="offline",
            prompt="consent",
            open_browser=can_open_browser(),
            authorization_prompt_message="Open this URL in a browser to approve the YouTube upload:\n{url}",
            success_message="Upload access approved. You can close this window.",
        )

    token_dir = os.path.dirname(os.path.abspath(token_file))
    os.makedirs(token_dir, exist_ok=True)
    with open(token_file, "w", encoding="utf-8") as handle:
        handle.write(credentials.to_json())
    try:
        os.chmod(token_file, 0o600)
    except OSError:
        pass

    return build(API_SERVICE_NAME, API_VERSION, credentials=credentials)


def resumable_upload(request):
    response = None
    error = None
    retry = 0
    while response is None:
        try:
            print("Uploading file...", flush=True)
            status, response = request.next_chunk()
            if status is not None:
                print("  {}% uploaded".format(int(status.progress() * 100)), flush=True)
        except HttpError as err:
            if err.resp.status in RETRIABLE_STATUS_CODES:
                error = "Retriable HTTP error {} occurred:\n{}".format(err.resp.status, err.content)
            else:
                fail("Upload failed with HTTP {}:\n{}".format(err.resp.status, err.content))
        except RETRIABLE_EXCEPTIONS as err:
            error = "Retriable error occurred: {}".format(err)
        else:
            error = None

        if error is not None:
            print(error, flush=True)
            retry += 1
            if retry > MAX_RETRIES:
                fail("Upload failed: no longer attempting to retry.")
            sleep_seconds = random.random() * (2 ** retry)
            print("Retrying in {:.1f}s...".format(sleep_seconds), flush=True)
            time.sleep(sleep_seconds)

    return response


def initialize_upload(youtube, args):
    tags = [tag.strip() for tag in args.keywords.split(",") if tag.strip()] or None
    body = {
        "snippet": {
            "title": args.title,
            "description": args.description,
            "tags": tags,
            "categoryId": args.category,
        },
        "status": {
            "privacyStatus": PRIVACY_STATUS,
            "selfDeclaredMadeForKids": MADE_FOR_KIDS,
        },
    }

    insert_request = youtube.videos().insert(
        part=",".join(body.keys()),
        body=body,
        media_body=MediaFileUpload(args.file, chunksize=CHUNK_SIZE, resumable=True),
    )
    return resumable_upload(insert_request)


def parse_args(argv):
    parser = argparse.ArgumentParser(
        description=(
            "Upload a video to YouTube Data API v3. Always Unlisted and not made for kids. "
            "Privacy status cannot be changed from the command line."
        )
    )
    parser.add_argument(
        "--file",
        required=True,
        help="Video file to upload (e.g. workspace/media/demo-final-youtube-1440p.mp4)",
    )
    parser.add_argument("--title", required=True, help="Video title (max 100 characters)")
    parser.add_argument("--description", default="", help="Video description")
    parser.add_argument("--keywords", default="", help="Comma-separated tags")
    parser.add_argument(
        "--thumbnail",
        help="Optional custom thumbnail image (.jpg, .jpeg, or .png, under 2 MB; 1280x720 recommended). Uploaded after the video.",
    )
    parser.add_argument(
        "--category",
        default="22",
        help="Numeric YouTube category ID (22 People & Blogs, 27 Education, 28 Science & Technology)",
    )
    parser.add_argument(
        "--client-secrets",
        default=os.environ.get("YOUTUBE_CLIENT_SECRETS", DEFAULT_CLIENT_SECRETS),
        help="OAuth desktop client JSON (default: .secrets/client_secret.json or YOUTUBE_CLIENT_SECRETS)",
    )
    parser.add_argument(
        "--token-file",
        default=os.environ.get("YOUTUBE_TOKEN_FILE", DEFAULT_TOKEN_FILE),
        help="Cached OAuth token path (default: .secrets/youtube-token.json or YOUTUBE_TOKEN_FILE)",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate the file and metadata, print the planned upload, and exit without calling Google",
    )
    return parser.parse_args(argv)


def main(argv=None):
    args = parse_args(argv)
    validate(args)

    if args.dry_run:
        print("Dry run OK. Planned upload:")
        print("  file: {}".format(args.file))
        print("  title: {}".format(args.title))
        print("  category: {}".format(args.category))
        print("  privacyStatus: {}".format(PRIVACY_STATUS))
        print("  selfDeclaredMadeForKids: {}".format(MADE_FOR_KIDS))
        print("  thumbnail: {}".format(args.thumbnail or "none"))
        print("  scope: {}".format(SCOPES[0]))
        return 0

    youtube = get_authenticated_service(args.client_secrets, args.token_file)
    try:
        response = initialize_upload(youtube, args)
    except HttpError as err:
        print("An HTTP error {} occurred:\n{}".format(err.resp.status, err.content), file=sys.stderr)
        return 1

    video_id = response.get("id") if isinstance(response, dict) else None
    if not video_id:
        print("The upload returned an unexpected response: {}".format(response), file=sys.stderr)
        return 1

    print("Uploaded as Unlisted, not made for kids: https://youtu.be/{}".format(video_id))
    print("Video ID: {}".format(video_id))

    if args.thumbnail:
        try:
            youtube.thumbnails().set(
                videoId=video_id,
                media_body=MediaFileUpload(args.thumbnail, mimetype=None),
            ).execute()
            print("Thumbnail set: {}".format(args.thumbnail))
        except HttpError as err:
            print(
                "The video uploaded, but setting the thumbnail failed with HTTP {}:\n{}".format(
                    err.resp.status, err.content
                ),
                file=sys.stderr,
            )
            return 1

    print("YouTube still processes uploads. Wait, then check the processed resolution and quality.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
