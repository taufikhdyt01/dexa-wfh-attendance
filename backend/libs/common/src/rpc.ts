import { HttpStatus } from '@nestjs/common';
import {
  ClientProxy,
  ClientsModule,
  RpcException,
  Transport,
} from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { env, envInt } from './env';

export interface RpcError {
  statusCode: number;
  message: string | string[];
}

export function rpcError(
  statusCode: HttpStatus,
  message: string,
): RpcException {
  return new RpcException({ statusCode, message } satisfies RpcError);
}

export function isRpcError(value: unknown): value is RpcError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'statusCode' in value &&
    'message' in value
  );
}

/** Sends a message and rethrows failures as RpcException so they keep their HTTP status across hops. */
export async function rpcCall<T>(
  client: ClientProxy,
  pattern: string,
  data: unknown,
): Promise<T> {
  try {
    return await firstValueFrom(client.send<T>(pattern, data));
  } catch (err) {
    if (isRpcError(err)) throw new RpcException(err);
    if ((err as NodeJS.ErrnoException)?.code === 'ECONNREFUSED') {
      throw rpcError(
        HttpStatus.SERVICE_UNAVAILABLE,
        `Service for "${pattern}" is unavailable`,
      );
    }
    throw err;
  }
}

/** TCP transport whose host/port come from `<PREFIX>_HOST` / `<PREFIX>_PORT`. */
export function tcpOptions(envPrefix: string) {
  return {
    transport: Transport.TCP as const,
    options: {
      host: env(`${envPrefix}_HOST`, '127.0.0.1'),
      port: envInt(`${envPrefix}_PORT`),
    },
  };
}

export function tcpClients(...clients: { name: string; envPrefix: string }[]) {
  return ClientsModule.register(
    clients.map(({ name, envPrefix }) => ({ name, ...tcpOptions(envPrefix) })),
  );
}
