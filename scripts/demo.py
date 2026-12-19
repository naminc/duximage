"""Create the demo cutout with the same U²-Netp model and normalization as DuxImage."""
from pathlib import Path
import numpy as np
import onnxruntime as ort
from PIL import Image

root = Path(__file__).resolve().parents[1]
images = root / "public/images"
image = Image.open(images / "iris-original.webp").convert("RGB")
sample = np.asarray(image.resize((320, 320), Image.Resampling.BILINEAR), dtype=np.float32)
sample /= max(float(sample.max()), 1)
tensor = ((sample - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]).transpose(2, 0, 1)
session = ort.InferenceSession(str(root / "public/models/u2netp.onnx"), providers=["CPUExecutionProvider"])
mask = session.run([session.get_outputs()[0].name], {session.get_inputs()[0].name: tensor[None].astype(np.float32)})[0].squeeze()
mask = (mask - mask.min()) / max(float(mask.max() - mask.min()), 1e-6)
alpha = Image.fromarray(np.uint8(mask * 255)).resize(image.size, Image.Resampling.BILINEAR)
image.putalpha(alpha)
image.save(images / "iris-cutout.webp", quality=89)
