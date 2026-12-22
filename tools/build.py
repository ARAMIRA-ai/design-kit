#!/usr/bin/env python3
"""Assemble the static designer kit from the website, docs and product logos."""

from __future__ import annotations

import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

KIT = Path(__file__).resolve().parents[1]
WEB_DIST = Path(os.environ.get("ARAMIRA_WEB_DIST", "/Users/ateska/Workspace/aramira/web/dist/aramira"))
DOCS_SRC = Path(os.environ.get("ARAMIRA_DOCS", "/Users/ateska/Workspace/aramira/docs"))
WEBUI = Path(os.environ.get("MICROLINK_WEBUI", "/Users/ateska/Workspace/webui/llm-microlink-webui"))
WEB_FONTS = Path("/Users/ateska/Workspace/aramira/web/static/fonts")

ABS_ATTR = re.compile(
    r"""(?P<attr>\b(?:href|src|action|content)=["'])(?P<url>/(?:static|en|docs|portal|favicon\.ico|site\.webmanifest|browserconfig\.xml)[^"']*)(?P<end>["'])""",
    re.I,
)
CSS_URL = re.compile(r"""url\((['"]?)/(static/[^'")]+)(['"]?)\)""")
INLINE_STATIC = re.compile(r"""(?P<q>['"])/static/(?P<rest>[^'"]+)(?P=q)""")


def rel(from_file: Path, target: Path) -> str:
    return Path(os.path.relpath(target, from_file.parent)).as_posix()


def copytree(src: Path, dst: Path) -> None:
    if dst.exists():
        shutil.rmtree(dst)
    shutil.copytree(src, dst)


def rewrite_url(url: str, html_file: Path) -> str:
    web_root = KIT / "web"
    docs_root = KIT / "docs"
    if url.startswith("/static/"):
        return rel(html_file, web_root / url.lstrip("/"))
    if url == "/en" or url == "/en/":
        return rel(html_file, web_root / "en" / "index.html")
    if url.startswith("/en/"):
        target = web_root / url.lstrip("/")
        if url.endswith("/"):
            target = target / "index.html"
        return rel(html_file, target)
    if url == "/docs" or url == "/docs/":
        return rel(html_file, docs_root / "index.html")
    if url.startswith("/docs/"):
        rest = url[len("/docs/") :]
        target = docs_root / rest
        if url.endswith("/") or "." not in Path(rest).name:
            target = docs_root / rest.rstrip("/") / "index.html"
        return rel(html_file, target)
    if url.startswith("/portal"):
        return "https://www.aramira.ai/portal/"
    if url.startswith("/favicon.ico") or url.startswith("/site.webmanifest") or url.startswith("/browserconfig.xml"):
        name = url.split("?", 1)[0].lstrip("/")
        suffix = url[len(url.split("?", 1)[0]) :]
        return rel(html_file, web_root / name) + suffix
    return url


def inject_assets(html: str, html_file: Path, extra_css: list[Path]) -> str:
    links = []
    for css in extra_css:
        links.append(f'<link rel="stylesheet" href="{rel(html_file, css)}">')
    links.append(f'<link rel="stylesheet" href="{rel(html_file, KIT / "kit-chrome.css")}">')
    links.append(f'<script src="{rel(html_file, KIT / "kit-runtime.js")}" defer></script>')
    chip = f'<a class="kit-chip" href="{rel(html_file, KIT / "index.html")}">Kit home</a>'
    html = html.replace("</head>", "\n".join(links) + "\n</head>", 1)
    if "</body>" in html:
        html = html.replace("</body>", chip + "\n</body>", 1)
    else:
        html += chip
    return html


def rewrite_html_file(path: Path, extra_css: list[Path]) -> None:
    text = path.read_text(encoding="utf-8")

    def repl(match: re.Match[str]) -> str:
        return match.group("attr") + rewrite_url(match.group("url"), path) + match.group("end")

    text = ABS_ATTR.sub(repl, text)
    text = text.replace('href="/"', f'href="{rewrite_url("/en/", path)}"')

    def inline_static(match: re.Match[str]) -> str:
        target = KIT / "web" / "static" / match.group("rest").split("?", 1)[0]
        suffix = ""
        if "?" in match.group("rest"):
            suffix = "?" + match.group("rest").split("?", 1)[1]
        return match.group("q") + rel(path, target) + suffix + match.group("q")

    text = INLINE_STATIC.sub(inline_static, text)
    path.write_text(inject_assets(text, path, extra_css), encoding="utf-8")


def rewrite_css_file(path: Path) -> None:
    text = path.read_text(encoding="utf-8")

    def repl(match: re.Match[str]) -> str:
        target = KIT / "web" / match.group(2)
        return f"url({match.group(1)}{rel(path, target)}{match.group(3)})"

    path.write_text(CSS_URL.sub(repl, text), encoding="utf-8")


def copy_fonts() -> None:
    dest = KIT / "fonts"
    dest.mkdir(exist_ok=True)
    for name in (
        "inter-latin-wght-normal.woff2",
        "inter-latin-ext-wght-normal.woff2",
        "montserrat-500.woff",
        "OFL-Inter.txt",
    ):
        src = WEB_FONTS / name
        if src.exists():
            shutil.copy2(src, dest / name)


def copy_logos() -> None:
    dest = KIT / "assets"
    dest.mkdir(exist_ok=True)
    logo_dir = WEBUI / "public" / "media" / "logo"
    for name in (
        "header-logo-full.svg",
        "header-logo-full-dark.svg",
        "sidebar-logo-full.svg",
        "sidebar-logo-full-dark.svg",
    ):
        shutil.copy2(logo_dir / name, dest / name)
    mark = Path("/Users/ateska/Workspace/aramira/web/static/img/logo-aramira.svg")
    if mark.exists():
        shutil.copy2(mark, dest / "logo-aramira.svg")


def build_web() -> None:
    if not WEB_DIST.exists():
        raise SystemExit(f"Website build not found: {WEB_DIST}")
    dest = KIT / "web"
    copytree(WEB_DIST, dest)
    extra = [KIT / "tokens.css"]
    for css in dest.rglob("*.css"):
        rewrite_css_file(css)
    for html in dest.rglob("*.html"):
        rewrite_html_file(html, extra)


def build_docs() -> None:
    dest = KIT / "docs"
    subprocess.run(
        ["mkdocs", "build", "-d", str(dest)],
        cwd=DOCS_SRC,
        check=True,
    )
    extra = [KIT / "tokens.css", KIT / "docs-overlay.css"]
    for html in dest.rglob("*.html"):
        text = html.read_text(encoding="utf-8")
        text = text.replace(
            "https://www.aramira.ai/static/",
            rel(html, KIT / "web" / "static") + "/",
        )
        text = text.replace(
            "https://www.aramira.ai/docs/",
            rel(html, KIT / "docs") + "/",
        )
        text = text.replace(
            "https://www.aramira.ai/",
            rel(html, KIT / "web" / "en" / "index.html"),
        )
        html.write_text(text, encoding="utf-8")
        rewrite_html_file(html, extra)


def main() -> int:
    copy_fonts()
    copy_logos()
    build_web()
    build_docs()
    print(f"Kit ready: {KIT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
