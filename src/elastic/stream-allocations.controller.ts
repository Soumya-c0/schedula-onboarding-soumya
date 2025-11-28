import { Controller, Post, Param, Query, ParseIntPipe, Get } from '@nestjs/common';
import { StreamAllocationService } from './stream-allocation.service';

@Controller('api/v1')
export class StreamAllocationsController {
  constructor(private readonly allocService: StreamAllocationService) {}

  // Trigger allocation for a doctor+date (doctor action)
  @Post('doctors/:id/elastic-slots/allocate')
  async allocate(
    @Param('id', ParseIntPipe) doctorId: number,
    @Query('date') date: string,
  ) {
    return this.allocService.allocateForDate(doctorId, date);
  }

  // List allocations for a doctor+date
  @Get('doctors/:id/elastic-slots/allocations')
  async list(
    @Param('id', ParseIntPipe) doctorId: number,
    @Query('date') date: string,
  ) {
    return this.allocService.getAllocationsForDate(doctorId, date);
  }
}
