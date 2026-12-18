import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { MessageType } from '../../../generated/prisma/client.js';

export class CreateMessageDto {
  @IsString()
  @IsNotEmpty()
  body: string;

  @IsEnum(MessageType)
  type: MessageType;
}
