import { ArgumentMetadata, BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { isValidObjectId } from 'mongoose';

/** PIPE - validates that a route parameter is a valid MongoDB ObjectId. */
@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string, metadata: ArgumentMetadata): string {
    if (!isValidObjectId(value)) throw new BadRequestException(`'${metadata.data ?? 'id'}' must be a valid ObjectId`);
    return value;
  }
}
