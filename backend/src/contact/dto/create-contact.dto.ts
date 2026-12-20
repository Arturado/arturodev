import { IsEmail, IsString, Matches, MaxLength } from 'class-validator';

export class CreateContactDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(120)
  name: string;

  @IsEmail()
  @MaxLength(254)
  email: string;

  @IsString()
  @Matches(/\S/)
  @MaxLength(5000)
  message: string;

  @IsString()
  @Matches(/^\S+$/)
  @MaxLength(8192)
  recaptchaToken: string;
}
