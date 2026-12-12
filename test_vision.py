"""Offline regressions for chapters 2–4. Run python -m unittest test_vision."""
import json
import math
import unittest
from importlib.util import find_spec
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import numpy as np

import MLP
import YOLO_SpaceNet as yolo


class VisionTests(unittest.TestCase):
    def test_saturated_loss(self):
        model = MLP.MLP(1, 1)
        for z in (-40., 40.):
            for label in (0, 1):
                model.b2[:] = z
                x = np.zeros((1, 1))
                y = np.array([label])
                model.forward(x)
                self.assertAlmostEqual(model.loss(y), math.exp(-40) if (z > 0) == label else 40., places=14)
                self.assertGreater(model.loss(y), 0.)
                self.assertLess(MLP.gradient_check(model, x, y), 1e-8)

    def test_epoch_mean_weights_images_in_both_python_trainers(self):
        import torch
        import SimpleCNN
        import dashboard

        model = torch.nn.Linear(2, 2, bias=False)
        with torch.no_grad():
            model.weight.copy_(torch.eye(2))
        optimizer = torch.optim.SGD(model.parameters(), lr=0.)
        criterion = torch.nn.CrossEntropyLoss()
        for tail in (4, 1):
            x = torch.tensor([[3., -1.]] * 4 + [[0., 2.]] * tail)
            y = torch.zeros(len(x), dtype=torch.long)
            loader = torch.utils.data.DataLoader(torch.utils.data.TensorDataset(x, y), batch_size=4)
            expected = criterion(x, y).item()
            session = dashboard.TrainingSession(None)
            with patch.object(dashboard, "conv1_filters", return_value=None):
                for train in (SimpleCNN.train_epoch, session._train_epoch):
                    _, loss = train(model, criterion, optimizer, loader, torch.device("cpu"))
                    self.assertAlmostEqual(loss, expected, places=6)

    def test_scale_provenance_and_conflicting_override(self):
        self.assertEqual(yolo.area_label(100, None), "100 px")
        for scale, value in [((.3, .3), 9), ((.6, .6), 36), ((.2, .3), 6)]:
            self.assertEqual(yolo.area_label(100, scale), f"{value:.1f} m²")
        with TemporaryDirectory() as folder, patch.object(yolo, "TILES", Path(folder) / "tiles"):
            yolo.TILES.mkdir()
            image = Path(folder) / "Paris_img10.jpg"
            tile = yolo.TILES / image.name
            image.write_bytes(b"unrelated")
            tile.write_bytes(b"original")
            tile.with_suffix(".json").write_text(json.dumps({
                "city": "AOI_3_Paris", "img": "img10", "crs": "EPSG:4326",
                "transform": [.2 / 111320, 0, 0, 0, -.3 / 111320, 0],
                "bounds": [0, -1, 1, 1], "width": 10, "height": 10
            }))
            self.assertIsNone(yolo.metres_per_pixel(image))
            self.assertEqual(yolo.metres_per_pixel(image, .6), (.6, .6))
            image.write_bytes(tile.read_bytes())
            self.assertEqual(yolo.area_label(100, yolo.metres_per_pixel(image, shape=(10, 10))), "6.0 m²")
            with self.assertWarns(UserWarning):
                self.assertEqual(yolo.metres_per_pixel(image, .6), (.6, .6))
            for invalid in (0, -1, math.inf, math.nan):
                with self.assertRaises(SystemExit):
                    yolo.metres_per_pixel(image, invalid)

    def test_weight_selection(self):
        with TemporaryDirectory() as folder, patch.object(yolo, "RUNS", Path(folder)):
            for suffix in ("scratch", "pretrained"):
                path = Path(folder) / f"seg-{suffix}" / "weights" / "best.pt"
                path.parent.mkdir(parents=True)
                path.touch()
            self.assertEqual(yolo.best_weights("seg", True).parents[1].name, "seg-scratch")
            self.assertEqual(yolo.best_weights("seg").parents[1].name, "seg-pretrained")


@unittest.skipUnless(all(find_spec(m) for m in ("shapely", "rasterio", "cv2", "certifi")),
                     "requires the optional YOLO data preparation packages")
class SatelliteTests(unittest.TestCase):
    def test_external_test_is_one_whole_city(self):
        import YOLO_SpaceNet_data as data

        for held in data.TILES:
            name = held.split("_", 2)[2]
            for city in data.TILES:
                self.assertEqual([data.tile_split(city, i, 1, name) for i in range(3)],
                                 ["test"] * 3 if held == city else ["val", "train", "train"])
                self.assertEqual(data.tile_split(city, 0, 1, None), "val")

    def test_hole_and_island_in_semantic_mask(self):
        import YOLO_SpaceNet_data as data

        def ring(role, lo, hi):
            coords = [(lo, lo), (hi, lo), (hi, hi), (lo, hi), (lo, lo)]
            return {"role": role, "geometry": [{"lon": x, "lat": y} for x, y in coords]}

        relation = {"type": "relation", "members": [ring("outer", 0, 10), ring("inner", 2, 8), ring("outer", 4, 6)]}
        geom = data.geometry(relation, metric=True)
        self.assertAlmostEqual(geom.area, 68)
        mask = np.zeros((10, 10), np.uint8)
        data.paint_polygons(mask, list(geom.geoms), 1, metric=True)
        self.assertEqual(mask.sum(), 68)
        self.assertEqual(mask[3, 3], 0)
        self.assertEqual(mask[5, 5], 1)
        self.assertAlmostEqual(data.geometry(relation).area, 100)

    def test_anisotropic_pixel_road_width(self):
        import YOLO_SpaceNet_data as data

        for line, expected in [([(5, 0), (5, 10)], 60), ([(0, 5), (10, 5)], 40)]:
            road = data.projected_road(data.LineString(line), 1.2, .2, .3)
            mask = np.zeros((10, 10), np.uint8)
            data.paint_polygons(mask, [road], 1, metric=True)
            self.assertEqual(mask.sum(), expected)


if __name__ == "__main__":
    unittest.main()
