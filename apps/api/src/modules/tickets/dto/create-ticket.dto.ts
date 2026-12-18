import { IsEmail, IsString, IsNotEmpty } from 'class-validator';

export class CreateTicketDto {
  @IsEmail()
  email: string;
  @IsString()
  @IsNotEmpty()
  name: string;
  @IsString()
  @IsNotEmpty()
  subject: string;
  @IsString()
  @IsNotEmpty()
  message: string;
}
