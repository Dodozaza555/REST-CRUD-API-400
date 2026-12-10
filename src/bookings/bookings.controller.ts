import {
  BadRequestException, Body, Controller, Delete, Get, HttpCode, Param,
  ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { BookingsService } from './bookings.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { UpdateBookingDto } from './dto/update-booking.dto.js';

const rooms = ['R301', 'R302', 'R401', 'R402'];

@Controller({ path: 'bookings', version: '1' })
export class BookingsController {
  constructor(private readonly service: BookingsService) {}

  @Get()
  findAll(
    @Query('room') room?: string,
    @Query('date') date?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    if (room && !rooms.includes(room)) throw new BadRequestException('room ต้องเป็น R301, R302, R401 หรือ R402');
    if (date) this.validateDate(date);
    const pageNumber = Number(page);
    const limitNumber = Number(limit);
    if (!Number.isInteger(pageNumber) || pageNumber < 1) throw new BadRequestException('page ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป');
    if (!Number.isInteger(limitNumber) || limitNumber < 1 || limitNumber > 50) throw new BadRequestException('limit ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 50');
    return this.service.findAll(room, date, pageNumber, limitNumber);
  }

  @Get('search')
  search(@Query('q') q?: string) {
    if (!q?.trim()) throw new BadRequestException('ต้องระบุคำค้น q ใน Query String');
    return { data: this.service.search(q) };
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateBookingDto) {
    this.validateCreate(dto);
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBookingDto) {
    this.validateUpdate(dto);
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.service.remove(id);
  }

  private validateCreate(dto: CreateBookingDto) {
    const allowed = ['room', 'bookedBy', 'date', 'startHour', 'hours'];
    if (!dto || allowed.some((key) => !(key in dto))) throw new BadRequestException('ข้อมูลการจองไม่ครบถ้วน');
    if (Object.keys(dto).some((key) => !allowed.includes(key))) throw new BadRequestException('มีเขตข้อมูลที่ไม่อนุญาต');
    this.validateFields(dto);
  }

  private validateUpdate(dto: UpdateBookingDto) {
    if (!dto || typeof dto !== 'object') throw new BadRequestException('ข้อมูลแก้ไขต้องเป็นอ็อบเจกต์');
    if (Object.keys(dto).length === 0) throw new BadRequestException('ต้องส่งเขตข้อมูลอย่างน้อยหนึ่งเขต');
    if (Object.keys(dto).some((key) => !['room', 'bookedBy', 'date', 'startHour', 'hours'].includes(key))) throw new BadRequestException('มีเขตข้อมูลที่ไม่อนุญาต');
    this.validateFields(dto);
  }

  private validateFields(dto: Partial<CreateBookingDto>) {
    if (dto.room !== undefined && !rooms.includes(dto.room)) throw new BadRequestException('room ต้องเป็น R301, R302, R401 หรือ R402');
    if (dto.bookedBy !== undefined && (typeof dto.bookedBy !== 'string' || dto.bookedBy.length < 1 || dto.bookedBy.length > 80)) throw new BadRequestException('bookedBy ต้องเป็นข้อความความยาว 1 ถึง 80 อักขระ');
    if (dto.date !== undefined) this.validateDate(dto.date);
    if (dto.startHour !== undefined && (!Number.isInteger(dto.startHour) || dto.startHour < 8 || dto.startHour > 18)) throw new BadRequestException('startHour ต้องเป็นจำนวนเต็มตั้งแต่ 8 ถึง 18');
    if (dto.hours !== undefined && (!Number.isInteger(dto.hours) || dto.hours < 1 || dto.hours > 4)) throw new BadRequestException('hours ต้องเป็นจำนวนเต็มตั้งแต่ 1 ถึง 4');
  }

  private validateDate(date: string) {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new BadRequestException('date ต้องอยู่ในรูปแบบ YYYY-MM-DD');
    const [year, month, day] = date.split('-').map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) throw new BadRequestException('date ต้องอยู่ในรูปแบบ YYYY-MM-DD');
  }
}
