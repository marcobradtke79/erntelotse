// Details of the selected element: name, measurements, exact size, edit mode, delete.

import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { measure, NAME_MAX_LENGTH, isUsablePolygon } from '../../logic/elements.js';
import { resizeRectangle, rotate, setEdgeLength } from '../../logic/geometry.js';
import { MODE_ICONS, editModes, modeHintKey as hintKeyFor, MAX_SIDE_FIELDS, sideLetter } from './editModes.js';
import { formatArea, formatLength } from '../../logic/units.js';
import AppIcon from '../AppIcon.js';
import LengthInput from '../LengthInput.js';
import PlantSelect from '../PlantSelect.js';
import { TYPE_ICONS } from './ToolPalette.js';
import { elementName } from './elementText.js';
import { plantingsOfBed, touchesYear } from '../../logic/plantings.js';
import { plantName, periodText } from '../bed/plantingText.js';
import PlantIcon from '../PlantIcon.js';

export default {
  name: 'ElementPanel',
  components: { AppIcon, LengthInput, PlantSelect, PlantIcon },
  props: {
    element: { type: Object, required: true },
    units: { type: String, default: 'metric' },
    editMode: { type: String, default: 'shape' },
    /** Corners can be added and removed on the map */
    advanced: { type: Boolean, default: false },
    /** { index } of the side whose field should get the focus (a new object each time) */
    focusSide: { type: Object, default: null },
    /** Plantings of the garden and the shown year: a bed lists what it holds */
    plantings: { type: Array, default: () => [] },
    year: { type: Number, default: () => new Date().getFullYear() },
  },
  emits: ['close', 'update', 'geometry', 'mode', 'delete', 'open-bed', 'gantt', 'advanced', 'invalid'],
  setup(props, { emit }) {
    const { t, locale } = useI18n();
    const name = ref(props.element.name);
    watch(() => props.element.name, (value) => {
      name.value = value;
    });

    const kind = computed(() => props.element.geometry.kind);
    const result = computed(() => measure(props.element));
    // Corners are stored to the millimetre, so a turned rectangle measures e.g. 6.001 m: show centimetres
    const cm = (value) => Math.round(value * 100) / 100;
    const rect = computed(() => {
      const found = kind.value === 'polygon' ? result.value.rectangle : null;
      return found ? { ...found, width: cm(found.width), depth: cm(found.depth) } : null;
    });
    const title = computed(() => elementName(props.element, t));
    const length = (value) => formatLength(value, props.units, locale.value);
    const area = (value) => formatArea(value, props.units, locale.value);
    const yearNow = new Date().getFullYear();
    const inBed = computed(() => (props.element.type === 'bed'
      ? plantingsOfBed(props.plantings, props.element.id)
        .filter((planting) => touchesYear(planting, props.year))
        .sort((a, b) => a.start.localeCompare(b.start))
        .map((planting) => ({ id: planting.id, plantId: planting.plantId, name: plantName(planting.plantId, t), when: periodText(planting, locale.value, t, props.year) }))
      : []));

    function saveName() {
      const value = name.value.trim().slice(0, NAME_MAX_LENGTH);
      if (value !== props.element.name) emit('update', { name: value });
    }

    // One field per side (a, b, c, …): setting it moves that side's end corner
    const sides = computed(() => (kind.value === 'polygon' && result.value.edges.length <= MAX_SIDE_FIELDS
      ? result.value.edges.map((length, index) => ({ index, letter: sideLetter(index), length: cm(length) }))
      : []));
    function setSide(side, value) {
      if (Math.abs(value - side.length) < 0.0005) return;
      const points = setEdgeLength(JSON.parse(JSON.stringify(props.element.geometry.points)), side.index, value);
      if (points && isUsablePolygon(points)) emit('geometry', { kind: 'polygon', points });
      else emit('invalid');
    }
    const root = ref(null);
    watch(() => props.focusSide, (target) => {
      const input = target ? root.value?.querySelector(`[data-side="${target.index}"] input`) : null;
      if (!input) return;
      input.scrollIntoView({ block: 'nearest' });
      input.focus();
      input.select();
    });

    function setRectangle(width, depth) {
      const points = resizeRectangle(props.element.geometry.points, width, depth);
      if (points) emit('geometry', { kind: 'polygon', points });
    }

    function setRotation(degrees) {
      const current = rect.value;
      if (!current) return;
      emit('geometry', { kind: 'polygon', points: rotate(props.element.geometry.points, degrees - current.rotation, current.center) });
    }

    function setDiameter(diameter) {
      emit('geometry', { ...props.element.geometry, radius: diameter / 2 });
    }

    function setLineWidth(width) {
      emit('geometry', { ...props.element.geometry, width });
    }

    function setYear(event) {
      const raw = event.target.value.trim();
      const year = raw === '' ? null : Number(raw);
      if (year !== null && (!Number.isInteger(year) || year < 1800 || year > yearNow + 1)) {
        event.target.value = props.element.plantedYear ?? '';
        return;
      }
      emit('update', { plantedYear: year });
    }

    const modes = computed(() => editModes(kind.value));
    const modeIcons = MODE_ICONS;
    const modeHintKey = computed(() => hintKeyFor(kind.value, props.editMode, props.advanced));

    return {
      t, name, kind, result, inBed, rect, title, length, area, saveName, setRectangle, setRotation, sides, setSide, root,
      setDiameter, setLineWidth, setYear, modes, modeIcons, modeHintKey, TYPE_ICONS, NAME_MAX_LENGTH, yearNow,
      roundAngle: (value) => Math.round(value * 10) / 10,
    };
  },
  template: `
    <section ref="root" class="element-panel" :aria-label="title">
      <div class="panel-header">
        <button type="button" class="btn btn-icon" :title="t('map.panel.back')" @click="$emit('close')">
          <AppIcon name="chevron-left" :label="t('map.panel.back')" />
        </button>
        <AppIcon :name="TYPE_ICONS[element.type]" />
        <h2>{{ title }}</h2>
      </div>
      <p class="muted small">{{ t('elements.types.' + element.type) }}</p>

      <div v-if="element.type === 'bed'" class="btn-row">
        <button type="button" class="btn btn-primary" @click="$emit('open-bed')">
          <AppIcon name="seedling" />
          <span>{{ t('map.panel.openBed') }}</span>
        </button>
        <button type="button" class="btn btn-secondary" @click="$emit('gantt')">
          <AppIcon name="calendar" />
          <span>{{ t('calendar.gantt.bedButton') }}</span>
        </button>
      </div>
      <section v-if="element.type === 'bed'" class="bed-contents" :aria-label="t('bed.inYear', { year })">
        <h3 class="small">{{ t('bed.inYear', { year }) }}</h3>
        <p v-if="!inBed.length" class="small muted">{{ t('map.panel.bedEmpty') }}</p>
        <ul v-else class="plain-list">
          <li v-for="planting in inBed" :key="planting.id" class="bed-contents-row">
            <PlantIcon :plant-id="planting.plantId" :size="24" />
            <span><strong>{{ planting.name }}</strong> <span class="muted small">{{ planting.when }}</span></span>
          </li>
        </ul>
      </section>

      <PlantSelect
        v-if="element.type === 'tree' || element.type === 'shrub'"
        :model-value="element.plantId ?? null"
        :placement="element.type"
        :label="t('map.panel.plant')"
        allow-none
        @update:model-value="$emit('update', { plantId: $event })"
      />

      <div class="field">
        <label for="element-name">{{ t('common.name') }}</label>
        <input id="element-name" v-model="name" class="input" type="text" :maxlength="NAME_MAX_LENGTH" autocomplete="off" @change="saveName" @keydown.enter="saveName" />
      </div>

      <dl class="measure-list">
        <template v-if="kind === 'polygon'">
          <div><dt>{{ t('map.panel.area') }}</dt><dd>{{ area(result.area) }}</dd></div>
          <div><dt>{{ t('map.panel.perimeter') }}</dt><dd>{{ length(result.perimeter) }}</dd></div>
        </template>
        <template v-else-if="kind === 'circle'">
          <div><dt>{{ t('map.panel.area') }}</dt><dd>{{ area(result.area) }}</dd></div>
        </template>
        <template v-else>
          <div><dt>{{ t('map.panel.length') }}</dt><dd>{{ length(result.length) }}</dd></div>
        </template>
      </dl>

      <div v-if="rect" class="size-grid">
        <LengthInput :label="t('map.panel.width')" :units="units" :model-value="rect.width" @update:model-value="setRectangle($event, rect.depth)" />
        <LengthInput :label="t('map.panel.depth')" :units="units" :model-value="rect.depth" @update:model-value="setRectangle(rect.width, $event)" />
        <LengthInput :label="t('map.panel.rotation')" quantity="degrees" :model-value="roundAngle(rect.rotation)" @update:model-value="setRotation" />
      </div>
      <fieldset v-if="sides.length" class="field">
        <legend>{{ t('map.panel.sides') }}</legend>
        <div class="size-grid">
          <div v-for="side in sides" :key="side.index" :data-side="side.index">
            <LengthInput :label="t('map.panel.side', { letter: side.letter })" :units="units" :model-value="side.length" @update:model-value="setSide(side, $event)" />
          </div>
        </div>
        <p class="field-hint">{{ t('map.panel.sidesHint') }}</p>
      </fieldset>
      <p v-else-if="kind === 'polygon'" class="field-hint">{{ t('map.panel.freeShapeHint') }}</p>
      <LengthInput v-if="kind === 'circle'" :label="t('map.panel.diameter')" :units="units" :model-value="result.diameter" @update:model-value="setDiameter" />
      <LengthInput v-if="kind === 'line'" :label="t('map.panel.width')" :units="units" :model-value="element.geometry.width" @update:model-value="setLineWidth" />

      <div v-if="element.type === 'tree' || element.type === 'shrub'" class="field">
        <label for="element-year">{{ t('map.panel.plantedYear') }}</label>
        <input id="element-year" class="input" type="number" inputmode="numeric" min="1800" :max="yearNow + 1" step="1" :value="element.plantedYear ?? ''" @change="setYear" />
      </div>

      <fieldset class="field">
        <legend>{{ t('map.panel.editMode') }}</legend>
        <div class="choice-group">
          <label class="choice" v-for="mode in modes" :key="mode">
            <input type="radio" name="edit-mode" :value="mode" :checked="editMode === mode" @change="$emit('mode', mode)" />
            <span><AppIcon :name="modeIcons[mode]" />{{ t('map.panel.mode.' + mode) }}</span>
          </label>
        </div>
        <p class="field-hint">{{ t('map.panel.modeHint.' + modeHintKey) }}</p>
        <label v-if="kind === 'polygon' && editMode === 'shape'" class="checkbox-row">
          <input type="checkbox" :checked="advanced" @change="$emit('advanced', $event.target.checked)" />
          <span>{{ t('map.panel.advanced') }}</span>
        </label>
      </fieldset>

      <div class="btn-row">
        <button type="button" class="btn btn-danger-outline" @click="$emit('delete')">
          <AppIcon name="trash" />
          <span>{{ t('common.delete') }}</span>
        </button>
      </div>
    </section>
  `,
};
