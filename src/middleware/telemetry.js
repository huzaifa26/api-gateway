const config = require('../config');

let sdk;

async function initTelemetry() {
  if (process.env.OTEL_ENABLED !== 'true' || config.nodeEnv === 'test') {
    return;
  }

  try {
    const { NodeSDK } = await import('@opentelemetry/sdk-node');
    const { getNodeAutoInstrumentations } = await import(
      '@opentelemetry/auto-instrumentations-node'
    );
    const { OTLPTraceExporter } = await import(
      '@opentelemetry/exporter-trace-otlp-http'
    );

    sdk = new NodeSDK({
      traceExporter: new OTLPTraceExporter({
        url:
          process.env.OTEL_EXPORTER_OTLP_ENDPOINT ||
          'http://localhost:4318/v1/traces',
      }),
      instrumentations: [getNodeAutoInstrumentations()],
      serviceName: 'ai-gateway',
    });

    sdk.start();
    console.log('[telemetry] OpenTelemetry initialized');
  } catch (err) {
    console.warn('[telemetry] Failed to init:', err.message);
  }
}

async function shutdownTelemetry() {
  if (sdk) {
    await sdk.shutdown();
  }
}

module.exports = { initTelemetry, shutdownTelemetry };
