import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ParkingService } from './src/server/oopEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json());

const parkingService = new ParkingService();

// ==========================================
// API ROUTES (Mirroring Java Controller)
// ==========================================

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

app.get('/api/parking/state', (_req, res) => {
  res.json({
    slots: parkingService.parkingLot.getSlotsDTO(),
    parkingRevenue: parkingService.transactionLogger.getTotalRevenue('PARKING'),
    recentParkingTransactions: parkingService.transactionLogger.getByCategory('PARKING'),
    settledReceipts: parkingService.getSettledReceipts(),
    tariffConfig: parkingService.getTariffConfig(),
    lastTrace: parkingService.getLastTrace(),
  });
});

app.post('/api/parking/enter', (req, res) => {
  try {
    const result = parkingService.enterParking(req.body ?? {});
    res.status(201).json(result);
  } catch (err) {
    const handled = parkingService.exceptionHandler.handle(err, 'POST /api/parking/enter');
    parkingService.setLastTrace(handled.oopTrace);
    res.status(handled.statusCode).json(handled.body);
  }
});

app.post('/api/parking/exit', (req, res) => {
  try {
    const result = parkingService.exitParking(req.body ?? {});
    res.status(200).json(result);
  } catch (err) {
    const handled = parkingService.exceptionHandler.handle(err, 'POST /api/parking/exit');
    parkingService.setLastTrace(handled.oopTrace);
    res.status(handled.statusCode).json(handled.body);
  }
});

app.post('/api/parking/slots/:slotId/maintenance', (req, res) => {
  try {
    const result = parkingService.toggleSlotMaintenance(
      req.params.slotId,
      Boolean(req.body?.maintenanceMode)
    );
    res.status(200).json(result);
  } catch (err) {
    const handled = parkingService.exceptionHandler.handle(
      err,
      `POST /api/parking/slots/${req.params.slotId}/maintenance`
    );
    parkingService.setLastTrace(handled.oopTrace);
    res.status(handled.statusCode).json(handled.body);
  }
});

app.post('/api/toll/pass', (req, res) => {
  try {
    const result = parkingService.passTollBooth(req.body ?? {});
    res.status(201).json(result);
  } catch (err) {
    const handled = parkingService.exceptionHandler.handle(err, 'POST /api/toll/pass');
    parkingService.setLastTrace(handled.oopTrace);
    res.status(handled.statusCode).json(handled.body);
  }
});

app.get('/api/toll/ledger', (_req, res) => {
  res.json({
    plazaName: parkingService.tollBooth.getPlazaName(),
    totalPasses: parkingService.tollBooth.getLedger().length,
    totalTollRevenue: parkingService.tollBooth.getTotalRevenue(),
    ledger: parkingService.tollBooth.getLedger(),
    wallets: parkingService.getWalletsDTO(),
    tariffConfig: parkingService.getTariffConfig(),
    lastTrace: parkingService.getLastTrace(),
  });
});

app.get('/api/toll/wallets', (_req, res) => {
  res.json({
    wallets: parkingService.getWalletsDTO(),
  });
});

app.post('/api/toll/wallets/recharge', (req, res) => {
  try {
    const result = parkingService.rechargeWallet(req.body ?? {});
    res.status(200).json(result);
  } catch (err) {
    const handled = parkingService.exceptionHandler.handle(err, 'POST /api/toll/wallets/recharge');
    parkingService.setLastTrace(handled.oopTrace);
    res.status(handled.statusCode).json(handled.body);
  }
});

app.post('/api/toll/wallets/status', (req, res) => {
  try {
    const result = parkingService.setWalletStatus(req.body ?? {});
    res.status(200).json(result);
  } catch (err) {
    const handled = parkingService.exceptionHandler.handle(err, 'POST /api/toll/wallets/status');
    parkingService.setLastTrace(handled.oopTrace);
    res.status(handled.statusCode).json(handled.body);
  }
});

app.get('/api/tariffs', (_req, res) => {
  res.json({
    tariffConfig: parkingService.getTariffConfig(),
    plazaName: parkingService.tollBooth.getPlazaName(),
  });
});

app.put('/api/tariffs', (req, res) => {
  try {
    const tariffConfig = parkingService.updateTariffs(req.body ?? {});
    res.status(200).json({
      tariffConfig,
      plazaName: parkingService.tollBooth.getPlazaName(),
      oopTrace: parkingService.getLastTrace(),
    });
  } catch (err) {
    const handled = parkingService.exceptionHandler.handle(err, 'PUT /api/tariffs');
    parkingService.setLastTrace(handled.oopTrace);
    res.status(handled.statusCode).json(handled.body);
  }
});

app.post('/api/tariffs/reset', (_req, res) => {
  const tariffConfig = parkingService.resetTariffsToDefault();
  res.status(200).json({
    tariffConfig,
    plazaName: parkingService.tollBooth.getPlazaName(),
    oopTrace: parkingService.getLastTrace(),
  });
});

app.get('/api/reports/summary', (_req, res) => {
  res.json({
    summary: parkingService.getAnalyticsSummary(),
    allTransactions: parkingService.transactionLogger.getAll(),
    settledReceipts: parkingService.getSettledReceipts(),
    tariffConfig: parkingService.getTariffConfig(),
  });
});

app.post('/api/system/reset', (_req, res) => {
  parkingService.resetState();
  res.json({
    slots: parkingService.parkingLot.getSlotsDTO(),
    parkingRevenue: parkingService.transactionLogger.getTotalRevenue('PARKING'),
    recentParkingTransactions: parkingService.transactionLogger.getByCategory('PARKING'),
    settledReceipts: parkingService.getSettledReceipts(),
    plazaName: parkingService.tollBooth.getPlazaName(),
    totalPasses: parkingService.tollBooth.getLedger().length,
    totalTollRevenue: parkingService.tollBooth.getTotalRevenue(),
    ledger: parkingService.tollBooth.getLedger(),
    wallets: parkingService.getWalletsDTO(),
    tariffConfig: parkingService.getTariffConfig(),
    oopTrace: parkingService.getLastTrace(),
  });
});

app.get('/api/java/rmd', (_req, res) => {
  const rmdPath = path.resolve(__dirname, 'Java_OOP_Architecture.rmd');
  if (!fs.existsSync(rmdPath)) {
    res.status(404).json({ error: true, message: 'Java_OOP_Architecture.rmd not found.' });
    return;
  }
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="Java_OOP_Architecture.rmd"');
  res.sendFile(rmdPath);
});

// ==========================================
// VITE DEV MIDDLEWARE / PRODUCTION STATIC
// ==========================================

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ParkToll Full-Stack Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
