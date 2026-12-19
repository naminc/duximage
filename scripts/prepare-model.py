"""Normalize equivalent fixed-shape pooling for the ONNX Runtime WebGPU JSEP kernel."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

import onnx
from onnx import helper, shape_inference

UPSTREAM_SHA256 = "309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8"


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("original", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    raw = args.original.read_bytes()
    if sha256(raw).hexdigest() != UPSTREAM_SHA256:
        raise ValueError("Input must be the verified rembg U²-Netp release artifact.")
    model = onnx.load_from_string(raw)
    graph = shape_inference.infer_shapes(model, strict_mode=True).graph
    dimensions = {
        item.name: [dim.dim_value for dim in item.type.tensor_type.shape.dim]
        for item in [*graph.input, *graph.value_info, *graph.output]
    }

    converted = 0
    for node in model.graph.node:
        if node.op_type != "MaxPool":
            continue
        attrs = {attr.name: helper.get_attribute_value(attr) for attr in node.attribute}
        if attrs.get("ceil_mode") != 1:
            continue
        shape = dimensions[node.input[0]]
        if (
            len(shape) != 4
            or any(size <= 0 or size % 2 for size in shape[-2:])
            or list(attrs["kernel_shape"]) != [2, 2]
            or list(attrs["strides"]) != [2, 2]
            or list(attrs.get("pads", [0, 0, 0, 0])) != [0, 0, 0, 0]
            or list(attrs.get("dilations", [1, 1])) != [1, 1]
            or attrs.get("auto_pad", b"NOTSET") != b"NOTSET"
        ):
            raise ValueError(f"Pooling at {node.name} cannot be normalized safely: {shape}, {attrs}")
        # For positive even spatial dimensions, unpadded 2×2 stride-2 pooling
        # has identical windows and output shape with floor or ceiling rounding.
        next(attr for attr in node.attribute if attr.name == "ceil_mode").i = 0
        converted += 1

    if not converted:
        raise ValueError("The upstream model did not have the expected pooling operators.")
    helper.set_model_props(model, {
        **{prop.key: prop.value for prop in model.metadata_props},
        "duximage.change": f"StackDux normalized ceil_mode in {converted} equivalent fixed-shape pooling operators.",
        "duximage.source_sha256": UPSTREAM_SHA256,
    })
    onnx.checker.check_model(model)
    output = model.SerializeToString(deterministic=True)
    args.output.write_bytes(output)
    print(f"Normalized {converted} pooling operators. SHA-256 {sha256(output).hexdigest()}. {len(output)} bytes.")


if __name__ == "__main__":
    main()
