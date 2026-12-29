#!/usr/bin/env python3
"""Pixel-art batch for Padezh story game — Node 2 ComfyUI via pop tunnel :18188.
Canonical Qwen-Image-2.1 graph. Outputs to src/art/ (resumable: skip existing)."""
import json, urllib.request, pathlib, sys, time

BASE = "http://127.0.0.1:18188"
OUT = pathlib.Path("/AI/agents/workspaces/_active/padezh-russian-tetris/src/art")
OUT.mkdir(parents=True, exist_ok=True)

STYLE = ("pixel art, 16-bit game art, crisp hard pixel edges, limited palette red black and cream, "
         "flat shading, retro game sprite, no text, no letters, no numbers, no watermark")
NEG = "photograph, 3d render, cgi, realistic, painterly, soft gradients, blurry, text, letters, numbers, watermark, logo, extra limbs, deformed hands"

ITEMS = [
    ("masha-bust", 512, 512, f"head and shoulders bust portrait of a young Russian woman, dark hair in a low bun, warm confident expression, cream sweater, plain cream background, {STYLE}"),
    ("mazen-bust", 512, 512, f"head and shoulders bust portrait of a man in his thirties, dark short hair, kind determined expression, black coat, plain cream background, {STYLE}"),
    ("father-bust", 512, 512, f"head and shoulders bust portrait of a stern retired Russian engineer, grey hair, thick eyebrows, immaculate dark suit, serious watchful expression, plain cream background, {STYLE}"),
    ("bg-dubai-bookshop", 1024, 576, f"interior of a Dubai old bookshop at dusk, shelves of books, warm lamp light, city skyline through window, {STYLE}"),
    ("bg-russia-street", 1024, 576, f"snowy Moscow street, classical apartment buildings, bare trees, overcast winter light, {STYLE}"),
    ("bg-father-suite", 1024, 576, f"strict hotel suite desk with a folio and red pen, dark wood, window with city lights, {STYLE}"),
    ("title-poster", 1024, 576, f"bold Soviet constructivist poster, giant red diagonal blocks, black skyline silhouette, cream paper, no text, {STYLE}"),
]

def post(path, data):
    req = urllib.request.Request(BASE + path, data=json.dumps(data).encode(),
                                 headers={"Content-Type": "application/json"})
    return json.load(urllib.request.urlopen(req, timeout=30))

def get_json(path):
    return json.load(urllib.request.urlopen(BASE + path, timeout=30))

def wf(prompt, w, h, seed):
    return {
        "1": {"class_type": "UNETLoader", "inputs": {"unet_name": "qwen_image_2.1_int8_convrot.safetensors", "weight_dtype": "default"}},
        "2": {"class_type": "CLIPLoader", "inputs": {"clip_name": "qwen3vl_8b_int8_convrot.safetensors", "type": "qwen_image", "device": "default"}},
        "3": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt, "clip": ["2", 0]}},
        "4": {"class_type": "CLIPTextEncode", "inputs": {"text": NEG, "clip": ["2", 0]}},
        "5": {"class_type": "EmptySD3LatentImage", "inputs": {"width": w, "height": h, "batch_size": 1}},
        "6": {"class_type": "ModelSamplingAuraFlow", "inputs": {"model": ["1", 0], "shift": 3.1}},
        "7": {"class_type": "KSampler", "inputs": {"seed": seed, "steps": 28, "cfg": 4.0, "sampler_name": "euler", "scheduler": "simple", "denoise": 1.0, "model": ["6", 0], "positive": ["3", 0], "negative": ["4", 0], "latent_image": ["5", 0]}},
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["7", 0], "vae": ["9", 0]}},
        "9": {"class_type": "VAELoader", "inputs": {"vae_name": "qwen_image_2.1_vae_bf16.safetensors"}},
        "10": {"class_type": "SaveImage", "inputs": {"filename_prefix": f"padezh/{'item'}", "images": ["8", 0]}},
    }

def main():
    # verify model names exist (fail fast)
    def opts(node, key):
        v = get_json(f"/object_info/{node}")[node]["input"]["required"][key]
        return v[0] if isinstance(v, list) and isinstance(v[0], list) else v
    unet = opts("UNETLoader", "unet_name")
    vae = opts("VAELoader", "vae_name")
    clip = opts("CLIPLoader", "clip_name")
    for name, opts in [("UNET", unet), ("VAE", vae), ("CLIP", clip)]:
        print(name, "count", len(opts))
    assert "qwen_image_2.1_int8_convrot.safetensors" in unet, "UNET missing"
    assert "qwen_image_2.1_vae_bf16.safetensors" in vae, "VAE missing"
    assert "qwen3vl_8b_int8_convrot.safetensors" in clip, "CLIP missing"

    for name, w, h, prompt in ITEMS:
        dest = OUT / f"{name}.png"
        if dest.exists():
            print("SKIP", name); continue
        g = wf(prompt, w, h, seed=hash(name) & 0xffffffff)
        g["10"]["inputs"]["filename_prefix"] = f"padezh/{name}"
        pid = post("/prompt", {"prompt": g})["prompt_id"]
        print("SUBMIT", name, pid, flush=True)
        for _ in range(120):
            hist = get_json(f"/history/{pid}")
            if pid in hist:
                st = hist[pid].get("status", {})
                if st.get("status_str") == "error":
                    print("ERROR", name, st); sys.exit(1)
                if st.get("completed"):
                    break
            time.sleep(5)
        else:
            print("TIMEOUT", name); sys.exit(1)
        out = hist[pid]["outputs"]["10"]["images"][0]
        data = urllib.request.urlopen(f"{BASE}/view?filename={out['filename']}&type={out['type']}&subfolder={out.get('subfolder','')}", timeout=30).read()
        dest.write_bytes(data)
        print("WROTE", dest, len(data), "bytes", flush=True)

if __name__ == "__main__":
    main()
