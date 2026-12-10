from supabase import create_client, Client
import uuid
from app.core.config import settings
import uuid
from io import BytesIO

from PIL import Image, UnidentifiedImageError

supabase: Client = create_client(
    settings.SUPABASE_URL,
    settings.SUPABASE_SECRET_KEY
)

def test_storage_connection():
    buckets = supabase.storage.list_buckets()

    print("Supabase Storage connection successful!")

    for bucket in buckets:
        print("Bucket:", bucket.name)


def upload_complaint_image(file):
    allowed_types = {
        "image/jpeg": ("jpg", "JPEG"),
        "image/png": ("png", "PNG"),
        "image/webp": ("webp", "WEBP")
    }

    # Check the declared MIME type
    if file.content_type not in allowed_types:
        raise ValueError("Only JPEG, PNG and WebP images are allowed")

    # Read at most 5 MB + 1 byte
    file_content = file.file.read(5 * 1024 * 1024 + 1)

    if not file_content:
        raise ValueError("The uploaded file is empty")

    if len(file_content) > 5 * 1024 * 1024:
        raise ValueError("Image size cannot exceed 5 MB")

    expected_extension, expected_format = allowed_types[file.content_type]

    # Verify that the file contains genuine image data
    try:
        image = Image.open(BytesIO(file_content))

        if image.format != expected_format:
            raise ValueError("File content does not match its declared image type")

        image.verify()

    except (UnidentifiedImageError, OSError):
        raise ValueError("The uploaded file is not a valid image")

    # Generate a unique filename
    file_name = f"{uuid.uuid4()}.{expected_extension}"

    # Upload the image to Supabase Storage
    try:
        supabase.storage.from_("complaint-images").upload(
            path=file_name,
            file=file_content,
            file_options={
                "content-type": file.content_type,
                "upsert": "false"
            }
        )
    except Exception as e:
        raise RuntimeError(
            "Failed to upload image to Supabase Storage"
        ) from e

    return file_name

def generate_complaint_image_url(image_path: str):
    try:
        response = supabase.storage.from_("complaint-images").create_signed_url(
            path=image_path,
            expires_in=300
        )

        return response["signedURL"]

    except Exception as e:
        raise RuntimeError(
            "Failed to generate a secure image URL"
        ) from e

def delete_complaint_image(image_path: str):
    if not image_path:
        return

    try:
        supabase.storage.from_("complaint-images").remove(
            [image_path]
        )

    except Exception as e:
        raise RuntimeError(
            "Failed to delete image from Supabase Storage"
        ) from e
