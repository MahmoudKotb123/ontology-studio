"use strict";

importScripts("../vendor/n3.min.js");

function termToJSON(term) {
  if (!term) return null;
  const out = { termType: term.termType, value: term.value };
  if (term.language) out.language = term.language;
  if (term.termType === "Literal" && term.datatype) out.datatype = term.datatype.value;
  return out;
}

self.onmessage = (event) => {
  const { id, type, payload } = event.data;
  try {
    if (type !== "parse") throw new Error(`Unsupported worker task: ${type}`);
    const prefixes = {};
    const quads = new N3.Parser(payload.baseIRI ? { baseIRI: payload.baseIRI } : {}).parse(
      String(payload.text),
      null,
      (prefix, iri) => { prefixes[prefix] = iri.value || String(iri); }
    );
    self.postMessage({
      id,
      result: {
        ok: true,
        prefixes,
        quads: quads.map((quad) => ({
          subject: termToJSON(quad.subject),
          predicate: termToJSON(quad.predicate),
          object: termToJSON(quad.object),
          graph: termToJSON(quad.graph),
        })),
      },
    });
  } catch (error) {
    self.postMessage({
      id,
      result: {
        ok: false,
        error: error.message || String(error),
        line: error.context?.line || null,
      },
    });
  }
};
