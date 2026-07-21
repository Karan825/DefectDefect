"""
DefectClassifier — a timm-backed transfer learning model.

Architecture:
  backbone (timm pretrained)
  ↓
  AdaptiveAvgPool (if needed)
  ↓
  Dropout
  ↓
  Linear(backbone_features → num_classes)

Usage:
  model = DefectClassifier.from_backbone("efficientnet_b0", num_classes=5)
  model.freeze_backbone()   # Train head only
  model.unfreeze_backbone() # Full fine-tune
"""
from __future__ import annotations

import torch
import torch.nn as nn
import timm
from loguru import logger


SUPPORTED_BACKBONES = {
    "efficientnet_b0": "efficientnet_b0",
    "convnext_tiny": "convnext_tiny",
    "vit_base_patch16_224": "vit_base_patch16_224",
    "swin_tiny_patch4_window7_224": "swin_tiny_patch4_window7_224",
}


class DefectClassifier(nn.Module):
    """
    Transfer-learning classifier built on top of any timm backbone.
    Designed to be architecture-agnostic and easily extensible.
    """

    def __init__(
        self,
        backbone_name: str,
        num_classes: int,
        dropout: float = 0.3,
        pretrained: bool = True,
    ) -> None:
        super().__init__()
        self.backbone_name = backbone_name
        self.num_classes = num_classes

        # Load backbone with no final classification layer
        self.backbone = timm.create_model(
            backbone_name,
            pretrained=pretrained,
            num_classes=0,  # remove head; we add our own
        )
        feature_dim = self.backbone.num_features
        logger.info(f"Loaded backbone '{backbone_name}' with {feature_dim} output features")

        # Custom classification head
        self.classifier = nn.Sequential(
            nn.Dropout(p=dropout),
            nn.Linear(feature_dim, num_classes),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        features = self.backbone(x)       # (B, feature_dim)
        logits = self.classifier(features)  # (B, num_classes)
        return logits

    def freeze_backbone(self) -> None:
        """Freeze all backbone parameters — only classifier trains."""
        for param in self.backbone.parameters():
            param.requires_grad = False
        logger.info("Backbone frozen — training classifier head only")

    def unfreeze_backbone(self) -> None:
        """Unfreeze all parameters for full fine-tuning."""
        for param in self.backbone.parameters():
            param.requires_grad = True
        logger.info("Backbone unfrozen — full fine-tuning enabled")

    def get_trainable_params(self) -> int:
        return sum(p.numel() for p in self.parameters() if p.requires_grad)

    @classmethod
    def from_backbone(
        cls,
        backbone_name: str,
        num_classes: int,
        pretrained: bool = True,
        dropout: float = 0.3,
    ) -> "DefectClassifier":
        if backbone_name not in SUPPORTED_BACKBONES:
            raise ValueError(
                f"Unsupported backbone '{backbone_name}'. "
                f"Choose from: {list(SUPPORTED_BACKBONES.keys())}"
            )
        return cls(
            backbone_name=backbone_name,
            num_classes=num_classes,
            pretrained=pretrained,
            dropout=dropout,
        )

    @classmethod
    def load_checkpoint(cls, checkpoint_path: str, device: str = "cpu") -> tuple["DefectClassifier", dict]:
        """Load a saved checkpoint; returns (model, metadata)."""
        ckpt = torch.load(checkpoint_path, map_location=device)
        model = cls(
            backbone_name=ckpt["backbone_name"],
            num_classes=ckpt["num_classes"],
            pretrained=False,  # weights come from checkpoint
        )
        model.load_state_dict(ckpt["model_state_dict"])
        metadata = {
            "class_names": ckpt.get("class_names", []),
            "backbone_name": ckpt["backbone_name"],
            "num_classes": ckpt["num_classes"],
            "best_accuracy": ckpt.get("best_accuracy"),
        }
        return model, metadata
