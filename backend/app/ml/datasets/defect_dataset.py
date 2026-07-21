"""
Custom PyTorch Dataset for the defect detection platform.
Loads images from a list of (path, label_index) pairs.
"""
from __future__ import annotations

import os
from pathlib import Path
from typing import Optional, Callable

import torch
from torch.utils.data import Dataset
from PIL import Image
import numpy as np


class DefectDataset(Dataset):
    """
    A reusable PyTorch Dataset for image classification.

    Args:
        samples: List of (absolute_image_path, class_index) tuples.
        class_names: Ordered list of class names (index == position).
        transform: torchvision transform pipeline.
    """

    def __init__(
        self,
        samples: list[tuple[str, int]],
        class_names: list[str],
        transform: Optional[Callable] = None,
    ) -> None:
        self.samples = samples
        self.class_names = class_names
        self.transform = transform

    def __len__(self) -> int:
        return len(self.samples)

    def __getitem__(self, idx: int) -> tuple[torch.Tensor, int]:
        img_path, label = self.samples[idx]
        try:
            image = Image.open(img_path).convert("RGB")
        except Exception as e:
            # Return a black image on load failure instead of crashing the batch
            image = Image.fromarray(np.zeros((224, 224, 3), dtype=np.uint8))

        if self.transform is not None:
            image = self.transform(image)

        return image, label

    @classmethod
    def from_directory_map(
        cls,
        class_to_paths: dict[str, list[str]],
        transform: Optional[Callable] = None,
    ) -> "DefectDataset":
        """
        Build a dataset from a mapping of class_name → [image_paths].
        Class indices are assigned alphabetically.
        """
        class_names = sorted(class_to_paths.keys())
        samples: list[tuple[str, int]] = []
        for idx, name in enumerate(class_names):
            for path in class_to_paths[name]:
                if os.path.isfile(path):
                    samples.append((path, idx))
        return cls(samples=samples, class_names=class_names, transform=transform)
