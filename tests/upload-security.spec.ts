import { expect, test } from "@playwright/test";
import { validateUploadFile } from "../lib/security";

function buildZip(entries: Array<{ name: string; content: string }>) {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const name = Buffer.from(entry.name, "utf8");
    const content = Buffer.from(entry.content, "utf8");
    const local = Buffer.alloc(30 + name.length + content.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt32LE(0, 14);
    local.writeUInt32LE(content.length, 18);
    local.writeUInt32LE(content.length, 22);
    local.writeUInt16LE(name.length, 26);
    name.copy(local, 30);
    content.copy(local, 30 + name.length);
    localParts.push(local);

    const central = Buffer.alloc(46 + name.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt32LE(0, 16);
    central.writeUInt32LE(0, 20);
    central.writeUInt32LE(content.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    name.copy(central, 46);
    centralParts.push(central);
    offset += local.length;
  }

  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...localParts, centralDirectory, end]);
}

function file(name: string, content: Buffer | string, type: string) {
  return new File([content], name, { type });
}

test("rejects an arbitrary binary file renamed to STL", async () => {
  const result = await validateUploadFile(file("model.stl", Buffer.alloc(64), "model/stl"), "model", { maxBytes: 50 * 1024 * 1024 });
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.reason).toBe("signature");
});

test("accepts a small ASCII STL with a valid model header", async () => {
  const content = "solid cube\nfacet normal 0 0 0\nouter loop\nendloop\nendfacet\nendsolid cube\n";
  const result = await validateUploadFile(file("model.stl", content, "model/stl"), "model", { maxBytes: 50 * 1024 * 1024 });
  expect(result.ok).toBe(true);
});

test("accepts a structurally valid 3MF and rejects traversal entries", async () => {
  const valid = buildZip([
    { name: "[Content_Types].xml", content: "<Types/>" },
    { name: "3D/3dmodel.model", content: "<model/>" },
  ]);
  const accepted = await validateUploadFile(file("model.3mf", valid, "application/zip"), "model", { maxBytes: 50 * 1024 * 1024 });
  expect(accepted.ok).toBe(true);

  const unsafe = buildZip([
    { name: "[Content_Types].xml", content: "<Types/>" },
    { name: "3D/../payload.model", content: "<model/>" },
  ]);
  const rejected = await validateUploadFile(file("unsafe.3mf", unsafe, "application/zip"), "model", { maxBytes: 50 * 1024 * 1024 });
  expect(rejected.ok).toBe(false);
  if (!rejected.ok) expect(rejected.reason).toBe("3mf-path");
});
