import { Component, Input, computed, effect, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Api, ZoneStore, slot } from '../core/api';
import { Icon, Notice } from './ui';

@Component({
  selector: 'app-zone-picker',
  imports: [FormsModule, Icon, Notice, NgTemplateOutlet],
  templateUrl: './zone-picker.html'
})
export class ZonePicker {
  @Input() forDengue = false;
  @Input() forAlerts = false;
  @Input() inline = false;
  @Input() provinceOnly = false;

  selectedLabel() {
    const zone = this.zone.zone();
    return this.provinceOnly ? [zone.depName, zone.provName].filter(Boolean).join(' / ') || 'Todo el Perú' : zone.label;
  }
  @Input() pilotLevel: 'district' | 'province' = 'district';
  readonly zone = inject(ZoneStore);
  readonly departments = slot();
  readonly provinces = slot();
  readonly districts = slot();
  private readonly api = inject(Api);
  private readonly department = computed(() => this.zone.zone().dep);
  private readonly province = computed(() => this.zone.zone().prov);

  constructor() {
    this.api.load(this.departments, 'territorios');
    effect(() => {
      const department = this.department();
      if (department) this.api.load(this.provinces, 'territorios?departamento=' + department);
    });
    effect(() => {
      const department = this.department(), province = this.province();
      if (!this.provinceOnly && province) this.api.load(this.districts, `territorios?departamento=${department}&provincia=${province}`);
    });
  }
}
