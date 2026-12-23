import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AuthModule } from './auth/auth.module.js';
import { PrismaModule } from './prisma.module.js';
import { DepartmentsModule } from './departments/departments.module.js';
import { PositionsModule } from './positions/positions.module.js';
import { RolesModule } from './roles/roles.module.js';
import { UserModule } from './users/user.modules.js';
import { StorageAreasModule } from './storage-areas/storage-areas.module.js';
import { TakesModule } from './takes/takes.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { DeliveriesModule } from './deliveries/deliveries.module.js';
import { RunningLowModule } from './running-low/running-low.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com
    ObserveModule.forRoot({
      appKey: 'YOUR_APP_KEY',
      appSecret: 'YOUR_APP_SECRET',
      serviceId: 'backend',
    }),
    AuthModule,
    PrismaModule,
    DepartmentsModule,
    PositionsModule,
    RolesModule,
    UserModule,
    StorageAreasModule,
    TakesModule,
    OrdersModule,
    DeliveriesModule,
    RunningLowModule,
  ],
})
export class AppModule {}
