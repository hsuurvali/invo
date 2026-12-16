"""Run a small LoRA/QLoRA experiment. Only use a reviewed base revision and the synthetic corpus."""

import argparse
import hashlib
import json
import re
import time
from pathlib import Path

import mlflow
import torch
from datasets import Dataset
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig

parser = argparse.ArgumentParser()
parser.add_argument("model")
parser.add_argument("revision")
parser.add_argument("--qlora", action="store_true")
args = parser.parse_args()
if not re.fullmatch("[a-f0-9]{40}", args.revision):
    parser.error("Provide immutable model revision")
torch.manual_seed(41)
device = "cuda" if torch.cuda.is_available() else "cpu"
if args.qlora and device != "cuda":
    parser.error("QLoRA requires CUDA in this experiment")
config = {"revision": args.revision, "trust_remote_code": False}
tokenizer = AutoTokenizer.from_pretrained(args.model, **config)
if args.qlora:
    config.update(
        device_map={"": 0},
        quantization_config=BitsAndBytesConfig(
            load_in_4bit=True, bnb_4bit_quant_type="nf4"
        ),
    )
model = AutoModelForCausalLM.from_pretrained(args.model, **config)
model = prepare_model_for_kbit_training(model) if args.qlora else model.to(device)
model = get_peft_model(
    model,
    LoraConfig(task_type="CAUSAL_LM", r=8, lora_alpha=16, target_modules="all-linear"),
)
model.train()
optimizer = torch.optim.AdamW(
    (p for p in model.parameters() if p.requires_grad), lr=0.0002
)
data = Path(__file__).with_name("corpus.txt").read_text(encoding="utf8")
rows = Dataset.from_dict({"text": data.splitlines()})
out = Path(__file__).parent.parent / "runs" / str(time.time_ns())
out.mkdir(parents=True)
mlflow.set_tracking_uri("sqlite:///" + str(out.resolve() / "mlflow.db"))
with mlflow.start_run():
    params = {
        **vars(args),
        "seed": 41,
        "lr": 0.0002,
        "data_sha256": hashlib.sha256(data.encode()).hexdigest(),
    }
    mlflow.log_params(params)
    for step, row in enumerate(rows):
        x = tokenizer(
            row["text"], return_tensors="pt", truncation=True, max_length=128
        ).to(device)
        optimizer.zero_grad()
        loss = model(**x, labels=x.input_ids).loss
        loss.backward()
        optimizer.step()
        mlflow.log_metric("loss", loss.item(), step=step)
    model.save_pretrained(out / "adapter")
    tokenizer.save_pretrained(out / "adapter")
    params["files"] = {
        p.name: hashlib.sha256(p.read_bytes()).hexdigest()
        for p in (out / "adapter").iterdir()
        if p.is_file()
    }
    (out / "manifest.json").write_text(json.dumps(params, indent=2))
