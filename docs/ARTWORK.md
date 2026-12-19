# DuxImage artwork

The homepage uses [iris-original.webp](../public/images/iris-original.webp) and [iris-cutout.webp](../public/images/iris-cutout.webp). The original was created with the built-in image generation tool. The cutout was generated from that original by [scripts/demo.py](../scripts/demo.py) with the same U²-Netp weights used by the app. Both assets are served locally. The homepage comparison uses a range input to reveal either version.

The optional artwork scripts use Python with Pillow. Rebuilding the model cutout also uses NumPy and ONNX Runtime. The application build uses the checked-in artwork and does not run Python.

## Generation prompt

> Use case: photorealistic-natural. Asset type: interactive before-and-after image-processing demo for a premium image tool. Create a landscape 3:2 studio macro photograph of one dramatic rich violet iris bloom, centered at x=50%, with frilled softly curling petals, subtle yellow flecks at its core, a slender green stem reaching the bottom edge, and one simple narrow leaf. Entire bloom fits comfortably in the frame and fills 64% of width, with beautiful nuanced organic petal texture and deep aubergine shadows. Background is a clean matte light dusty lavender seamless studio backdrop with subtle optical falloff. Editorial product photography, crisp contours for segmentation, gentle directional daylight. No letters, no logos, no frames, no interface, no grids, no collage.
