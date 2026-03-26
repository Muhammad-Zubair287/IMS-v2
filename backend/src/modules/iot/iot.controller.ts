import { Request, Response } from 'express'

import { sendSuccess } from '@/utils/apiResponse'

import { iotService } from './iot.service'

export class IoTController {
  async listDevices(req: Request, res: Response): Promise<void> {
    const data = await iotService.listDevices(req.user!.tenantId, req.query as never)
    sendSuccess(res, data)
  }

  async getDeviceById(req: Request, res: Response): Promise<void> {
    const data = await iotService.getDeviceById(req.user!.tenantId, req.params.id)
    sendSuccess(res, data)
  }

  async createDevice(req: Request, res: Response): Promise<void> {
    const data = await iotService.createDevice(req.user!.tenantId, req.user!.sub, req.body)
    sendSuccess(res, data)
  }

  async updateDevice(req: Request, res: Response): Promise<void> {
    const data = await iotService.updateDevice(req.user!.tenantId, req.params.id, req.body)
    sendSuccess(res, data)
  }

  async decommissionDevice(req: Request, res: Response): Promise<void> {
    const data = await iotService.decommissionDevice(req.user!.tenantId, req.params.id)
    sendSuccess(res, data)
  }

  async restartDevice(req: Request, res: Response): Promise<void> {
    const data = await iotService.restartDevice(req.user!.tenantId, req.params.id)
    sendSuccess(res, data)
  }

  async setDeviceInterval(req: Request, res: Response): Promise<void> {
    const data = await iotService.setDeviceInterval(req.user!.tenantId, req.params.id, req.body)
    sendSuccess(res, data)
  }

  async getRecentReadings(req: Request, res: Response): Promise<void> {
    const data = await iotService.getRecentReadings(req.user!.tenantId, req.query as never)
    sendSuccess(res, data)
  }

  async getLatestReadings(req: Request, res: Response): Promise<void> {
    const data = await iotService.getLatestReadings(req.user!.tenantId, req.query as never)
    sendSuccess(res, data)
  }

  async getWarehouseReadings(req: Request, res: Response): Promise<void> {
    const data = await iotService.getWarehouseReadings(req.user!.tenantId, {
      warehouseId: req.params.warehouseId,
      ...req.query,
    } as never)
    sendSuccess(res, data)
  }

  async getReadingsHistory(req: Request, res: Response): Promise<void> {
    const data = await iotService.getReadingsHistory(req.user!.tenantId, req.query as never)
    sendSuccess(res, data)
  }

  async createEpcMapping(req: Request, res: Response): Promise<void> {
    const data = await iotService.createEpcMapping(req.user!.tenantId, req.user!.sub, req.body)
    sendSuccess(res, data)
  }

  async getEpcMapping(req: Request, res: Response): Promise<void> {
    const data = await iotService.getEpcMapping(req.user!.tenantId, req.params.epc)
    sendSuccess(res, data)
  }

  async deleteEpcMapping(req: Request, res: Response): Promise<void> {
    const data = await iotService.deleteEpcMapping(req.user!.tenantId, req.params.epc)
    sendSuccess(res, data)
  }

  async listUnmappedRfid(req: Request, res: Response): Promise<void> {
    const data = await iotService.listUnmappedRfid(req.user!.tenantId)
    sendSuccess(res, data)
  }

  async mapUnmappedRfid(req: Request, res: Response): Promise<void> {
    const data = await iotService.mapUnmappedRfid(req.user!.tenantId, req.user!.sub, req.body)
    sendSuccess(res, data)
  }

  async listAlerts(req: Request, res: Response): Promise<void> {
    const data = await iotService.listAlerts(req.user!.tenantId)
    sendSuccess(res, data)
  }

  async listAlertHistory(req: Request, res: Response): Promise<void> {
    const data = await iotService.listAlertHistory(req.user!.tenantId, req.query as never)
    sendSuccess(res, data)
  }

  async acknowledgeAlert(req: Request, res: Response): Promise<void> {
    const data = await iotService.acknowledgeAlert(req.user!.tenantId, req.params.id, req.body.note)
    sendSuccess(res, data)
  }
}

export const iotController = new IoTController()
