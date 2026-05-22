const config = require('../config');

let pipelinePromise;

async function getPipeline() {
  if (config.skipEmbedder) {
    return null;
  }
  if (!pipelinePromise) {
    pipelinePromise = (async () => {
      const { pipeline } = await import('@xenova/transformers');
      return pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', {
        quantized: true,
      });
    })();
  }
  return pipelinePromise;
}

async function embed(text) {
  const pipe = await getPipeline();
  if (!pipe) {
    return null;
  }
  const output = await pipe(text, { pooling: 'mean', normalize: true });
  return Array.from(output.data);
}

function toVectorLiteral(embedding) {
  return `[${embedding.join(',')}]`;
}

module.exports = { embed, toVectorLiteral, getPipeline };
