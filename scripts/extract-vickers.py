"""Read the published Vickers XLSX with Python's standard library; print numeric rows.

Usage: python3 scripts/extract-vickers.py 13102_2016_52_MOESM2_ESM.xlsx > /tmp/vickers.json
Download: https://www.ebi.ac.uk/europepmc/webservices/rest/PMC5000509/supplementaryFiles
The browser app does not download or process this research dataset.
"""
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET

namespace = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
with zipfile.ZipFile(sys.argv[1]) as archive:
    strings = ["".join(item.itertext()) for item in ET.fromstring(archive.read("xl/sharedStrings.xml")).findall("s:si", namespace)]
    rows = ET.fromstring(archive.read("xl/worksheets/sheet1.xml")).find("s:sheetData", namespace)
    headers = {}
    output = []
    for index, row in enumerate(rows):
        record = {}
        for cell in row:
            column = re.match(r"[A-Z]+", cell.attrib["r"])[0]
            value = cell.find("s:v", namespace)
            if value is None:
                continue
            if index == 0:
                headers[column] = strings[int(value.text)] if cell.get("t") == "s" else value.text
            elif cell.get("t") != "s" and column in headers:
                record[headers[column]] = float(value.text)
        if index and "id" in record:
            output.append(record)
    json.dump(output, sys.stdout, allow_nan=False)
