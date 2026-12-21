import { Type } from 'class-transformer';
import {
  Equals,
  IsEmail,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class RequestContactDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(120)
  name: string;

  @IsEmail()
  @MaxLength(254)
  email: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;
}

export class RequestConsentDto {
  @Equals(true)
  accepted: boolean;

  @Equals('r4-v1')
  version: string;
}

export class CreateContactRequestDto {
  @Equals(1)
  schemaVersion: number;

  @IsIn(['project', 'call'])
  kind: 'project' | 'call';

  @IsUUID('4')
  clientRequestId: string;

  @IsIn(['es', 'en'])
  locale: 'es' | 'en';

  @ValidateNested()
  @Type(() => RequestContactDto)
  contact: RequestContactDto;

  @ValidateNested()
  @Type(() => RequestConsentDto)
  consent: RequestConsentDto;

  @IsString()
  @Matches(/^\S+$/)
  @MaxLength(8192)
  recaptchaToken: string;

  @IsObject()
  payload: Record<string, unknown>;
}
