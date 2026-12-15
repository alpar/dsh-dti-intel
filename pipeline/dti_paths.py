#!/usr/bin/env python3
"""Portable path resolution for the DTI analysis tools.

Mirrors lib/paths.js so the Python tools and the plugin agree on where the
pipeline lives and where DSH keeps profile-local state. No absolute user path
appears in source; every default is derived at runtime.
"""
import os
from pathlib import Path

PIPELINE_DIRNAME = "digital-twin-intel-pipeline"
ROOT_ENV = "DTI_PIPELINE_ROOT"
LEGACY_ROOT_ENV = "HERMES_HOME"


def _expand(value):
    text = str(value or "").strip()
    if not text:
        return ""
    if text == "~":
        return str(Path.home())
    if text.startswith("~/"):
        return str(Path.home() / text[2:])
    return text


def default_pipeline_root(environ=None):
    env = os.environ if environ is None else environ
    for key in (ROOT_ENV, LEGACY_ROOT_ENV):
        explicit = _expand(env.get(key))
        if explicit:
            return str(Path(explicit).resolve())
    return str((Path.home() / ".dsh" / "automation" / PIPELINE_DIRNAME).resolve())


def pipeline_sub(*parts):
    return str(Path(default_pipeline_root()).joinpath(*parts))


def cache_file():
    return pipeline_sub("data", "news-pipeline", "cache.json")


def dedup_db():
    return pipeline_sub("cron", "dedup_db_industry_intel.json")


def sessions_root():
    explicit = _expand(os.environ.get("DSH_SESSIONS_ROOT"))
    return str(Path(explicit).resolve()) if explicit else str((Path.home() / ".dsh" / "sessions").resolve())


def feishu_state():
    explicit = _expand(os.environ.get("DSH_FEISHU_STATE"))
    return str(Path(explicit).resolve()) if explicit else str((Path.home() / ".dsh" / "feishu-im" / "state.json").resolve())


def profile_dirs():
    """Every installed profile, not just the one named 'desktop'."""
    result = []
    active = _expand(os.environ.get("DSH_PROFILE_HOME"))
    if active:
        result.append(Path(active).resolve())
    base = Path.home() / ".dsh" / "profiles"
    try:
        for child in sorted(base.iterdir()):
            if child.is_dir() or child.is_symlink():
                result.append(child.resolve())
    except OSError:
        pass
    if not result:
        result.append(base.resolve())
    return list(dict.fromkeys(result))


def profile_bin(name, env_key=None):
    """Find a profile-local CLI with an explicit override first."""
    if env_key:
        explicit = _expand(os.environ.get(env_key))
        if explicit and Path(explicit).exists():
            return str(Path(explicit).resolve())
    for directory in profile_dirs():
        candidate = directory / "node_modules" / ".bin" / name
        if candidate.exists():
            return str(candidate.resolve())
    return ""


def profile_package(package_name, env_key=None):
    """Find an installed DSH package directory across profiles."""
    if env_key:
        explicit = _expand(os.environ.get(env_key))
        if explicit and Path(explicit).exists():
            return str(Path(explicit).resolve())
    for directory in profile_dirs():
        candidate = directory / "node_modules" / package_name
        if candidate.exists():
            return str(candidate.resolve())
    return ""
