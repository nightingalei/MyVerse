from __future__ import annotations

import argparse
from pathlib import Path
from typing import Iterable


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description=(
            "对低结构地貌纹理执行自动切片，并对每个切片做偏移接缝混合，"
            "输出更适合重复拼接的 PNG 图块。"
        )
    )
    parser.add_argument("input", help="输入图片路径，支持 jpg/png 等 Pillow 可读取格式")
    parser.add_argument("output", help="输出目录")
    parser.add_argument(
        "--chunk-size",
        type=int,
        required=True,
        help="切片尺寸，单位像素，当前为正方形切片",
    )
    parser.add_argument(
        "--blend-width",
        type=int,
        default=None,
        help="边缘无缝混合宽度，默认自动取 chunk-size 的 12.5%%",
    )
    parser.add_argument(
        "--resize-to",
        default=None,
        help="可选，先将输入图缩小到指定分辨率后再切片，格式为 WIDTHxHEIGHT",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=0,
        help="可选随机种子，用于选择切片起始偏移位置",
    )
    parser.add_argument(
        "--prefix",
        default="tile",
        help="输出文件名前缀，默认 tile",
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


def blend_images(image_a, image_b, alpha: float):
    Image = ensure_pillow()
    return Image.blend(image_a, image_b, alpha)


def new_image(mode: str, size: tuple[int, int]):
    Image = ensure_pillow()
    return Image.new(mode, size)


def validate_chunk_size(chunk_size: int) -> None:
    if chunk_size <= 0:
        raise ValueError("chunk-size 必须大于 0")


def compute_blend_width(chunk_size: int, blend_width: int | None) -> int:
    if blend_width is None:
        blend_width = max(8, chunk_size // 8)
    blend_width = min(blend_width, max(1, chunk_size // 2))
    if blend_width <= 0:
        raise ValueError("blend-width 必须大于 0")
    return blend_width


def validate_image_size(width: int, height: int, chunk_size: int) -> None:
    if width < chunk_size or height < chunk_size:
        raise ValueError("输入图片尺寸必须不小于 chunk-size")
    if width % chunk_size != 0 or height % chunk_size != 0:
        raise ValueError(
            "输入图片宽高必须能被 chunk-size 整除，"
            "这样才能按原始分辨率稳定输出切片数量"
        )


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


def wrapped_crop(image, left: int, top: int, width: int, height: int):
    result = new_image(image.mode, (width, height))
    source_width, source_height = image.size

    left = left % source_width
    top = top % source_height

    remaining_y = height
    dest_y = 0
    current_top = top

    while remaining_y > 0:
        copy_height = min(remaining_y, source_height - current_top)
        remaining_x = width
        dest_x = 0
        current_left = left

        while remaining_x > 0:
            copy_width = min(remaining_x, source_width - current_left)
            piece = image.crop(
                (
                    current_left,
                    current_top,
                    current_left + copy_width,
                    current_top + copy_height,
                )
            )
            result.paste(piece, (dest_x, dest_y))
            remaining_x -= copy_width
            dest_x += copy_width
            current_left = 0

        remaining_y -= copy_height
        dest_y += copy_height
        current_top = 0

    return result


def wrap_shift(image, shift_x: int, shift_y: int):
    width, height = image.size
    return wrapped_crop(image, -shift_x, -shift_y, width, height)


def blend_factor(distance: int, radius: int) -> float:
    if radius <= 0:
        return 1.0
    normalized = min(max(distance / radius, 0.0), 1.0)
    return 1.0 - normalized


def blend_vertical_center_seam(tile, blend_width: int):
    width, height = tile.size
    result = tile.copy()
    center = width // 2
    radius = max(1, blend_width // 2)

    start = max(0, center - radius)
    end = min(width, center + radius)

    for x in range(start, end):
        mirror_x = (x + center) % width
        alpha = blend_factor(abs(x - center), radius)
        current_col = result.crop((x, 0, x + 1, height))
        mirror_col = tile.crop((mirror_x, 0, mirror_x + 1, height))
        result.paste(blend_images(current_col, mirror_col, alpha * 0.5), (x, 0))
    return result


def blend_horizontal_center_seam(tile, blend_width: int):
    width, height = tile.size
    result = tile.copy()
    center = height // 2
    radius = max(1, blend_width // 2)

    start = max(0, center - radius)
    end = min(height, center + radius)

    for y in range(start, end):
        mirror_y = (y + center) % height
        alpha = blend_factor(abs(y - center), radius)
        current_row = result.crop((0, y, width, y + 1))
        mirror_row = tile.crop((0, mirror_y, width, mirror_y + 1))
        result.paste(blend_images(current_row, mirror_row, alpha * 0.5), (0, y))
    return result


def make_seamless_tile(tile, blend_width: int):
    width, height = tile.size
    if blend_width >= width or blend_width >= height:
        raise ValueError("blend-width 必须小于切片宽高")

    shifted = wrap_shift(tile, width // 2, height // 2)
    blended = blend_vertical_center_seam(shifted, blend_width)
    blended = blend_horizontal_center_seam(blended, blend_width)
    return wrap_shift(blended, -(width // 2), -(height // 2))


def generate_tiles(image, chunk_size: int, blend_width: int, seed: int):
    width, height = image.size
    columns = width // chunk_size
    rows = height // chunk_size

    if width == chunk_size:
        column_offset = 0
    else:
        column_offset = seed % columns

    if height == chunk_size:
        row_offset = 0
    else:
        row_offset = (seed // max(1, columns)) % rows

    for row in range(rows):
        for column in range(columns):
            left = ((column + column_offset) % columns) * chunk_size
            top = ((row + row_offset) % rows) * chunk_size
            tile = wrapped_crop(image, left, top, chunk_size, chunk_size)
            tile = make_seamless_tile(tile, blend_width)
            yield row, column, tile


def save_tiles(tiles: Iterable[tuple[int, int, object]], output_dir: Path, prefix: str) -> int:
    count = 0
    output_dir.mkdir(parents=True, exist_ok=True)
    for row, column, tile in tiles:
        path = output_dir / f"{prefix}_r{row:02d}_c{column:02d}.png"
        tile.save(path, format="PNG")
        count += 1
    return count


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()

    validate_chunk_size(args.chunk_size)
    blend_width = compute_blend_width(args.chunk_size, args.blend_width)
    resize_to = parse_resize_to(args.resize_to)

    Image = ensure_pillow()

    input_path = Path(args.input)
    output_dir = Path(args.output)

    image = Image.open(input_path).convert("RGBA")
    image = maybe_resize_image(image, resize_to)
    width, height = image.size
    validate_image_size(width, height, args.chunk_size)

    tiles = generate_tiles(image, args.chunk_size, blend_width, args.seed)
    tile_count = save_tiles(tiles, output_dir, args.prefix)

    columns = width // args.chunk_size
    rows = height // args.chunk_size
    print(
        "完成："
        f"输入 {width}x{height}，"
        f"chunk {args.chunk_size}x{args.chunk_size}，"
        f"输出 {rows}x{columns} = {tile_count} 张 PNG"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
