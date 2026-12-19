import { IsEmail, IsString, Matches, MaxLength } from 'class-validator';

export class CommentPostQueryDto {
  @IsString()
  @Matches(/^\S+$/)
  @MaxLength(128)
  postId: string;
}

export class CreateCommentDto extends CommentPostQueryDto {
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
  content: string;

  @IsString()
  @Matches(/^\S+$/)
  @MaxLength(8192)
  recaptchaToken: string;
}
