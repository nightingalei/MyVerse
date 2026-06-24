from __future__ import annotations

import argparse
from pathlib import Path


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="将输入图片文件转换为 PNG 格式。"
    )
    parser.add_argument("input", help="输入文件路径，支持 Pillow 可读取格式")
    parser.add_argument("output", help="输出 PNG 文件路径")
    parser.add_argument(
        "--resize-to",
        default=None,
        help="可选，先将输入图缩小到指定分辨率后再输出 PNG，格式为 WIDTHxHEIGHT",
    )
    return parser


def ensure_pillow():
    try:
        from PIL import Image
    except ModuleNotFoundError as exc:  # pragma: no cover - depends on environment
        raise SystemExit(
            "缺少 Pillow。请先安装工具依赖，例如：pip install .[tools]"
        ) from exc
    return Image


def normalize_image_mode(image):
    if image.mode in {"RGBA", "LA"}:
        return image.convert("RGBA")
    if image.mode == "P":
        return image.convert("RGBA")
    if image.mode == "RGB":
        return image
    return image.convert("RGB")


def parse_resize_to(value: str | None) -> tuple[int, int] | None:
    if value is None:
        return None

    normalized = value.lower().replace(" ", "")
    if "x" not in normalized:
        raise ValueError("resize-to 格式必须为 WIDTHxHEIGHT，例如 1024x1024")

    raw_width, raw_height = normalized.split("x", 1)
    try:
        width = int(raw_width)
        height = int(raw_height)
    except ValueError as exc:
        raise ValueError("resize-to 宽高必须是整数") from exc

    if width <= 0 or height <= 0:
        raise ValueError("resize-to 宽高必须大于 0")

    return width, height


def maybe_resize_image(image, resize_to: tuple[int, int] | None):
    if resize_to is None:
        return image

    target_width, target_height = resize_to
    source_width, source_height = image.size

    if target_width > source_width or target_height > source_height:
        raise ValueError("resize-to 只支持缩小，不支持放大到超过原图分辨率")

    if (target_width, target_height) == image.size:
        return image

    Image = ensure_pillow()
    return image.resize((target_width, target_height), Image.Resampling.LANCZOS)


def convert_to_png(
    input_path: Path,
    output_path: Path,
    resize_to: tuple[int, int] | None = None,
) -> None:
    Image = ensure_pillow()

    if not input_path.is_file():
        raise FileNotFoundError(f"输入文件不存在：{input_path}")

    if output_path.suffix.lower() != ".png":
        raise ValueError("输出文件扩展名必须为 .png")

    output_path.parent.mkdir(parents=True, exist_ok=True)

    with Image.open(input_path) as source_image:
        image = normalize_image_mode(source_image)
        image = maybe_resize_image(image, resize_to)
        image.save(output_path, format="PNG")


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()

    input_path = Path(args.input)
    output_path = Path(args.output)
    resize_to = parse_resize_to(args.resize_to)

    convert_to_png(input_path, output_path, resize_to=resize_to)
    print(f"完成：{input_path} -> {output_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
