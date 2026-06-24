from __future__ import annotations

from pathlib import Path
import typer
import uvicorn

from myverse.ir_builder import write_build
from myverse.validator import validate_spec


app = typer.Typer(help="MyVerse CLI")


@app.command()
def validate(spec_root: Path = Path("spec")) -> None:
    result = validate_spec(spec_root)

    if result.errors:
        typer.echo("Validation failed:\n")
        for err in result.errors:
            typer.echo(f"  [ERROR] {err}")
        if result.warnings:
            typer.echo("\nWarnings:")
            for warning in result.warnings:
                typer.echo(f"  [WARN] {warning}")
        raise typer.Exit(code=1)

    typer.echo("Validation passed.")
    typer.echo(f"Loaded objects: {len(result.objects)}")

    if result.warnings:
        typer.echo("Warnings:")
        for warning in result.warnings:
            typer.echo(f"  [WARN] {warning}")


@app.command("build-ir")
def build_ir_cmd(
    spec_root: Path = Path("spec"),
    output: Path = Path("build/ir_dump/myverse_ir.json"),
) -> None:
    result = validate_spec(spec_root)
    if result.errors:
        typer.echo("Cannot build IR because validation failed:\n")
        for err in result.errors:
            typer.echo(f"  [ERROR] {err}")
        if result.warnings:
            typer.echo("\nWarnings:")
            for warning in result.warnings:
                typer.echo(f"  [WARN] {warning}")
        raise typer.Exit(code=1)

    assets_output = write_build(spec_root, output)
    typer.echo(f"IR written to: {output}")
    if assets_output is not None:
        typer.echo(f"Assets copied to: {assets_output}")

    if result.warnings:
        typer.echo("Warnings:")
        for warning in result.warnings:
            typer.echo(f"  [WARN] {warning}")

@app.command("serve-ir")
def serve_ir(
    json_file: Path = typer.Argument(..., exists=True, readable=True, help="Path to IR json file"),
    host: str = typer.Option("127.0.0.1", help="Server host"),
    port: int = typer.Option(8000, help="Server port"),
    reload: bool = typer.Option(False, help="Enable auto reload for development"),
) -> None:
    """
    Start a local web server to visualize MyVerse IR JSON.
    """
    from myverse.server.app import create_app

    app_instance = create_app(json_file)
    uvicorn.run(app_instance, host=host, port=port, reload=reload)

if __name__ == "__main__":
    app()
