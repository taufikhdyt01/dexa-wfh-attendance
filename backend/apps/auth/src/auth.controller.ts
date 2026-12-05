import {
  AuthResult,
  EmployeeView,
  JwtPayload,
  LoginDto,
  PATTERNS,
  rpcCall,
  rpcError,
  SERVICES,
} from '@app/common';
import { Controller, HttpStatus, Inject } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ClientProxy, MessagePattern, Payload } from '@nestjs/microservices';

@Controller()
export class AuthController {
  constructor(
    @Inject(SERVICES.EMPLOYEE) private readonly employees: ClientProxy,
    private readonly jwt: JwtService,
  ) {}

  @MessagePattern(PATTERNS.AUTH_LOGIN)
  async login(@Payload() credentials: LoginDto): Promise<AuthResult> {
    const user = await rpcCall<EmployeeView | null>(
      this.employees,
      PATTERNS.EMPLOYEE_VALIDATE_CREDENTIALS,
      credentials,
    );
    if (!user)
      throw rpcError(HttpStatus.UNAUTHORIZED, 'Invalid email or password');

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.fullName,
    };
    return { accessToken: await this.jwt.signAsync(payload), user };
  }
}
