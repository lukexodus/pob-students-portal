const test = require("node:test");
const assert = require("node:assert");

const { selectDataFields } = require("../lib/dataRequest.js");

test("an anonymous caller may ask for what the sign-in screen needs", () => {
  const { fields, denied } = selectDataFields(["sections", "subjects"], false);
  assert.deepEqual(fields, ["sections", "subjects"]);
  assert.deepEqual(denied, []);
});

test("an anonymous caller cannot list stored filenames", () => {
  const { fields, denied } = selectDataFields(["uploadsFilenames", "postsImagesFilenames"], false);
  assert.deepEqual(fields, []);
  assert.deepEqual(denied, ["uploadsFilenames", "postsImagesFilenames"]);
});

test("a mixed request keeps the allowed fields and reports the refused ones", () => {
  const { fields, denied } = selectDataFields(["sections", "uploadsFilenames"], false);
  assert.deepEqual(fields, ["sections"]);
  assert.deepEqual(denied, ["uploadsFilenames"]);
});

test("a signed-in caller gets everything it asks for", () => {
  const { fields, denied } = selectDataFields(["uploadsFilenames", "places", "categories"], true);
  assert.deepEqual(fields, ["uploadsFilenames", "places", "categories"]);
  assert.deepEqual(denied, []);
});

test("a malformed request yields nothing rather than throwing", () => {
  assert.deepEqual(selectDataFields(undefined, false), { fields: [], denied: [] });
  assert.deepEqual(selectDataFields([1, null, "sections"], false).fields, ["sections"]);
});
