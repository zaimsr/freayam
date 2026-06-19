/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface SensorReadings {
  suhu: number;
  kelembaban: number;
}

export interface RelayStates {
  relay1: boolean;
  relay2: boolean;
  relay3: boolean;
  relay4: boolean;
}

export interface AppLog {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'success' | 'warn' | 'error';
}

export interface RelayConfig {
  id: keyof RelayStates;
  label: string;
  defaultName: string;
  icon: string;
  color: string;
}
