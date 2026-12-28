import os

# Stops Colab asking for access to a saved token. This must come before the transformers import.
os.environ["HF_HUB_DISABLE_IMPLICIT_TOKEN"] = "1"

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

NAME = "Qwen/Qwen2.5-0.5B"
device = "cuda" if torch.cuda.is_available() else "cpu"
model = None  # lets go of an earlier copy, so that running this again does not hold two in memory
tok = AutoTokenizer.from_pretrained(NAME)
model = AutoModelForCausalLM.from_pretrained(NAME, dtype=torch.float32).to(device).eval()
print(f"{sum(p.numel() for p in model.parameters()):,} weights, on {device}")
