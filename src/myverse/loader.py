from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List
import yaml
import frontmatter


SPEC_DIRS = {
    "characters": "character",
    "items": "item",
    "locations": "location",
    "scenes": "scene",
    "resources": "resource_manifest",
    "eras": "era",
    "chronicles": "chronicle_event",
}

SPEC_DOC_NAMES = {"README.md"}


def load_md_file(path: Path) -> Dict[str, Any]:
    """Load a Markdown file with frontmatter."""
    with path.open("r", encoding="utf-8") as f:
        post = frontmatter.load(f)

    # Get frontmatter data
    data = dict(post.metadata)

    # Parse markdown content for text blocks
    content = post.content.strip()
    if content:
        text_blocks = parse_markdown_content(content)
        if text_blocks:
            data['text'] = text_blocks

    if not isinstance(data, dict):
        raise ValueError(f"Frontmatter root must be a mapping: {path}")

    return data


def load_yaml_file(path: Path) -> Dict[str, Any]:
    """Load a YAML file (for resources)."""
    with path.open("r", encoding="utf-8") as f:
        data = yaml.safe_load(f)

    if not isinstance(data, dict):
        raise ValueError(f"YAML root must be a mapping: {path}")

    return data


def parse_markdown_content(content: str) -> Dict[str, str]:
    """Parse markdown content to extract text blocks."""
    lines = content.split('\n')
    text_blocks = {}
    current_section = None
    current_content = []

    for line in lines:
        line = line.strip()
        if line.startswith('# '):
            # Save previous section
            if current_section and current_content:
                text_blocks[current_section.lower()] = '\n'.join(current_content).strip()
            # Start new section
            current_section = line[2:].strip()
            current_content = []
        elif current_section:
            current_content.append(line)

    # Save last section
    if current_section and current_content:
        text_blocks[current_section.lower()] = '\n'.join(current_content).strip()

    return text_blocks if text_blocks else None


def collect_spec_files(spec_root: Path) -> List[Path]:
    files: List[Path] = []
    for subdir in SPEC_DIRS:
        current = spec_root / subdir
        if not current.exists():
            continue

        if subdir == "resources":
            # Resources still use YAML
            files.extend(sorted(current.glob("*.yaml")))
            files.extend(sorted(current.glob("*.yml")))
        else:
            # Other types use Markdown
            files.extend(
                path for path in sorted(current.glob("*.md"))
                if path.name not in SPEC_DOC_NAMES
            )

    return files


def load_spec_file(path: Path) -> Dict[str, Any]:
    """Load a spec file, determining format by file extension."""
    if path.suffix.lower() in ['.yaml', '.yml']:
        return load_yaml_file(path)
    elif path.suffix.lower() == '.md':
        return load_md_file(path)
    else:
        raise ValueError(f"Unsupported file extension: {path.suffix}")
