import {
  Controller,
  Post,
  Param,
  Body,
  Get,
  Query,
  ParseIntPipe,
  UsePipes,
  ValidationPipe,
  Patch,
} from '@nestjs/common';
import { ElasticSlotsService } from './elastic-slots.service';
import { CreateElasticSlotDto } from './dto/create-elastic-slot.dto';
import { ExpandSessionDto } from './dto/expand-session.dto';
import { ExpandStreamSessionDto } from './dto/expand-stream.dto';
import { ShrinkSessionDto } from './dto/shrink-session.dto';
import { ShrinkStreamDto } from './dto/shrink-stream.dto';
import { UpdateElasticSessionDto } from './dto/update-elastic-session.dto';


@Controller('api/v1')
export class ElasticSlotsController {
  constructor(private readonly elasticService: ElasticSlotsService) {}

  // Doctor creates or updates elastic slot config for a specific date
  @Post('doctors/:id/elastic-slots')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async upsert(
    @Param('id', ParseIntPipe) doctorId: number,
    @Body() dto: CreateElasticSlotDto,
  ) {
    return this.elasticService.upsertElasticSlot(doctorId, dto);
  }

  // Get elastic slot info for doctor + date
  // GET /api/v1/doctors/:id/elastic-slots?date=2025-11-30
  @Get('doctors/:id/elastic-slots')
  async getForDate(
    @Param('id', ParseIntPipe) doctorId: number,
    @Query('date') date: string,
  ) {
    return this.elasticService.getSlotsForDoctor(doctorId, date);
  }

  @Patch('doctors/:id/elastic-slots/expand')
async expandSession(
  @Param('id', ParseIntPipe) doctorId: number,
  @Query('date') date: string,
  @Body() dto: ExpandSessionDto,
) {
  return this.elasticService.expandSession(doctorId, date, dto.addCapacity);
}

@Post(':doctorId/stream/expand')
expandStream(
  @Param('doctorId') doctorId: number,
  @Query('date') date: string,
  @Body() dto: ExpandStreamSessionDto,
) {
  return this.elasticService.expandStreamSession(
    doctorId,
    date,
    dto.addCapacity,
  );
}

@Patch('doctors/:id/elastic-slots/stream/expand')
  async expandStreamPatch(
    @Param('id', ParseIntPipe) doctorId: number,
    @Query('date') date: string,
    @Body() dto: ExpandStreamSessionDto,
  ) {
    return this.elasticService.expandStreamSession(
      doctorId,
      date,
      dto.addCapacity,
    );
  }

  @Patch('doctors/:id/elastic-slots/shrink')
async shrinkSession(
  @Param('id', ParseIntPipe) doctorId: number,
  @Query('date') date: string,
  @Body() dto: ShrinkSessionDto,
) {
  return this.elasticService.shrinkSession(
    doctorId,
    date,
    dto.reduceCapacity,
  );
}

@Patch('doctors/:id/elastic-slots/shrink-stream')
async shrinkStream(
  @Param('id', ParseIntPipe) doctorId: number,
  @Query('date') date: string,
  @Body() dto: ShrinkStreamDto,
) {
  return this.elasticService.shrinkStreamSession(
    doctorId,
    date,
    dto.reduceCapacity,
  );
}

@Patch('doctors/:id/elastic-slots/update')
async updateElasticConfig(
  @Param('id', ParseIntPipe) doctorId: number,
  @Query('date') date: string,
  @Body() dto: UpdateElasticSessionDto,
) {
  return this.elasticService.updateConfig(doctorId, date, dto);
}


}
