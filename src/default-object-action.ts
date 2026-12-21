import type { Request }          from '@itrocks/action-request'
import { resolveDefaultObjects } from './default-object'

export class DefaultObjectAction
{

	async getObject<T extends object>(request: Request<T>)
	{
		return await request.getObject() ?? await resolveDefaultObjects(new request.type)
	}

}
