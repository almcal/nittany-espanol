"""Remove Thebe (live code cells) from every page.

The book has no code cells. Jupyter Book 1 with sphinx-thebe 0.3.1 injects the
Thebe configuration script twice, which raises
"Identifier 'THEBE_JS_URL' has already been declared" in the browser console.
"""


def _is_thebe(asset):
    name = str(getattr(asset, "filename", "") or "")
    body = str(getattr(asset, "attributes", {}).get("body", "") or "")
    return "thebe" in name.lower() or "THEBE" in body


def strip_thebe(app, pagename, templatename, context, doctree):
    for key in ("script_files", "css_files"):
        if key in context:
            context[key] = [a for a in context[key] if not _is_thebe(a)]


def setup(app):
    app.connect("html-page-context", strip_thebe, priority=900)
    return {"parallel_read_safe": True, "parallel_write_safe": True}
