"""Regression checks for single and multi-resolution product logos."""
from pathlib import Path
import struct
import unittest

from release_metadata import favicon_sizes


class IconTest(unittest.TestCase):
    def test_product_icons(self):
        for product in ('pc-checkup', 'random-ppobgi', 'bible-reader'):
            data = (Path(__file__).resolve().parents[1] / product / 'favicon.ico').read_bytes()
            self.assertEqual(favicon_sizes(product, data), '16x16 32x32 48x48')
            last = bytearray(data[38:54])
            payload = data[struct.unpack_from('<I', last, 12)[0]:]
            struct.pack_into('<I', last, 12, 22)
            single = struct.pack('<HHH', 0, 1, 1) + last + payload
            self.assertEqual(favicon_sizes(product, single), '48x48')
            for invalid in (data[:-1], data + b'x', data[:6] + b'\x20' + data[7:], single[:18] + bytes(4) + single[22:]):
                with self.assertRaises(RuntimeError):
                    favicon_sizes(product, invalid)


if __name__ == '__main__':
    unittest.main()
