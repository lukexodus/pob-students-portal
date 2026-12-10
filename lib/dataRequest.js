// `/data` answers several shapes from one endpoint. The sign-in and registration screens
// ask for sections and subjects before a session exists, so the endpoint cannot simply
// require authentication. Everything else it serves is a list of stored filenames, which
// tells an anonymous caller what documents and images the school holds.

const ANONYMOUS_FIELDS = new Set(["sections", "subjects"]);

function selectDataFields(requested, isAuthenticated) {
  const asked = Array.isArray(requested) ? requested.filter((field) => typeof field === "string") : [];

  if (isAuthenticated) {
    return { fields: asked, denied: [] };
  }

  const denied = asked.filter((field) => !ANONYMOUS_FIELDS.has(field));
  return { fields: asked.filter((field) => ANONYMOUS_FIELDS.has(field)), denied };
}

module.exports = { ANONYMOUS_FIELDS, selectDataFields };
