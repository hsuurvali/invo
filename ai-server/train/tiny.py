"""Small causal Transformer trained from scratch on the bundled synthetic Estonian corpus."""

import hashlib
import json
import time
from pathlib import Path

import torch
from torch import nn

root = Path(__file__).parent
config = json.loads((root / "tiny.json").read_text())
raw = (root / "corpus.txt").read_bytes().replace(b"\r\n", b"\n")
text = raw.decode()
alphabet = sorted(set(text))
tokens = torch.tensor([alphabet.index(c) for c in text])
torch.manual_seed(config["seed"])
torch.set_num_threads(2)
device = "cuda" if torch.cuda.is_available() else "cpu"
size = config["width"]
length = config["context"]


class Model(nn.Module):
    def __init__(self):
        super().__init__()
        self.token = nn.Embedding(len(alphabet), size)
        self.position = nn.Embedding(length, size)
        self.layers = nn.TransformerEncoder(
            nn.TransformerEncoderLayer(
                size, config["heads"], 4 * size, dropout=0, batch_first=True
            ),
            config["layers"],
        )
        self.output = nn.Linear(size, len(alphabet))

    def forward(self, x):
        pos = torch.arange(x.shape[1], device=x.device)
        mask = pos[None, :] > pos[:, None]
        return self.output(self.layers(self.token(x) + self.position(pos), mask=mask))


def batch(data):
    starts = torch.randint(len(data) - length, (config["batch"],))
    seq = data[starts[:, None] + torch.arange(length + 1)].to(device)
    return seq[:, :-1], seq[:, 1:]


def loss(pair):
    x, y = pair
    return nn.functional.cross_entropy(model(x).transpose(1, 2), y)


if __name__ == "__main__":
    model = Model().to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=config["lr"])
    split = int(0.8 * len(tokens))
    validation = batch(tokens[split:])
    initial = loss(validation).item()
    for _ in range(config["steps"]):
        optimizer.zero_grad()
        error = loss(batch(tokens[:split]))
        error.backward()
        optimizer.step()
    model.eval()
    with torch.no_grad():
        final = loss(validation).item()
    if not torch.isfinite(torch.tensor(final)):
        raise ValueError("nonfinite loss")
    out = root.parent / "runs" / str(time.time_ns())
    out.mkdir(parents=True)
    file = out / "model.pt"
    torch.save(
        {"weights": model.state_dict(), "alphabet": alphabet, "config": config}, file
    )
    manifest = {
        "config": config,
        "device": device,
        "torch": torch.__version__,
        "data_sha256": hashlib.sha256(raw).hexdigest(),
        "model_sha256": hashlib.sha256(file.read_bytes()).hexdigest(),
        "validation_initial": initial,
        "validation_final": final,
    }
    (out / "manifest.json").write_text(json.dumps(manifest, indent=2))
    print(json.dumps(manifest))
