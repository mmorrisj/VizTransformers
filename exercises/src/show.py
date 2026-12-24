import base64
import json
import zlib

from IPython.display import HTML, IFrame, display

SITE = "https://mmorrisj.github.io/VizTransformers/"


def show(view, result):
    """Opens the 3D viewer with your result. The result travels in the part of the link after #, which browsers do not send to the site."""
    packed = base64.urlsafe_b64encode(zlib.compress(json.dumps(result, separators=(",", ":")).encode(), 9)).decode().rstrip("=")
    link = f"{SITE}?show={view}#{packed}"
    display(HTML(f'<a href="{link}" target="_blank">Open in a full window</a>'), IFrame(link, width="100%", height=640))
