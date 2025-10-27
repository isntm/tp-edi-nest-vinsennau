import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { readJSON, writeJSON } from '../common/file-db';

type Duenio = { id:number; nombre:string; telefono:string };
type Mascota = { id:number; nombre:string; especie:string; duenioId:number };
type Turno = { id:number; mascotaId:number; fechaISO:string; motivo?:string };
type Tratamiento = { id:number; mascotaId:number; descripcion:string; fechaISO:string };

const P = {
  duenios: 'data/duenios.json',
  mascotas: 'data/mascotas.json',
  turnos: 'data/turnos.json',
  tratamientos: 'data/tratamientos.json',
};

@Injectable()
export class ClinicaService {
  // util
  private nextId(list: {id:number}[]) { return list.length ? Math.max(...list.map(x=>x.id))+1 : 1; }

  // === Dueños ===
  listDuenios(){ return readJSON<Duenio[]>(P.duenios, []); }

  getDuenio(id:number){
    const x = this.listDuenios().find(d=>d.id===id);
    if(!x) throw new NotFoundException('Dueño no encontrado');
    return x;
  }

  createDuenio(data: Omit<Duenio,'id'>){
    if(!data?.nombre) throw new BadRequestException('nombre requerido');
    const list = this.listDuenios();
    const nuevo = { id: this.nextId(list), ...data };
    writeJSON(P.duenios, [...list, nuevo]);
    return nuevo;
  }

  putDuenio(id:number, data: Omit<Duenio,'id'>){
    if(!data?.nombre) throw new BadRequestException('nombre requerido');
    const list = this.listDuenios();
    const i = list.findIndex(d=>d.id===id);
    if(i<0) throw new NotFoundException('Dueño no encontrado');
    list[i] = { id, ...data };
    writeJSON(P.duenios, list);
    return list[i];
  }

  patchDuenio(id:number, data: Partial<Omit<Duenio,'id'>>){
    const list = this.listDuenios();
    const i = list.findIndex(d=>d.id===id);
    if(i<0) throw new NotFoundException('Dueño no encontrado');
    list[i] = { ...list[i], ...data };
    writeJSON(P.duenios, list);
    return list[i];
  }

  // === Mascotas ===
  listMascotas(){ return readJSON<Mascota[]>(P.mascotas, []); }

  getMascota(id:number){
    const x = this.listMascotas().find(m=>m.id===id);
    if(!x) throw new NotFoundException('Mascota no encontrada');
    return x;
  }

  createMascota(data: Omit<Mascota,'id'>){
    if(!data?.duenioId) throw new BadRequestException('duenioId requerido');
    this.getDuenio(data.duenioId); // valida dueño existente
    if(!data?.nombre) throw new BadRequestException('nombre requerido');
    const list = this.listMascotas();
    const nuevo = { id: this.nextId(list), ...data };
    writeJSON(P.mascotas, [...list, nuevo]);
    return nuevo;
  }

  putMascota(id:number, data: Omit<Mascota,'id'>){
    this.getDuenio(data.duenioId);
    if(!data?.nombre) throw new BadRequestException('nombre requerido');
    const list = this.listMascotas();
    const i = list.findIndex(m=>m.id===id);
    if(i<0) throw new NotFoundException('Mascota no encontrada');
    list[i] = { id, ...data };
    writeJSON(P.mascotas, list);
    return list[i];
  }

  patchMascota(id:number, data: Partial<Omit<Mascota,'id'>>){
    const list = this.listMascotas();
    const i = list.findIndex(m=>m.id===id);
    if(i<0) throw new NotFoundException('Mascota no encontrada');
    const nuevo = { ...list[i], ...data } as Mascota;
    if(nuevo.duenioId) this.getDuenio(nuevo.duenioId); // revalida
    list[i] = nuevo;
    writeJSON(P.mascotas, list);
    return list[i];
  }

  // === Turnos ===
  listTurnos(){ return readJSON<Turno[]>(P.turnos, []); }

  createTurno(data: Omit<Turno,'id'>){
    this.getMascota(data.mascotaId);
    const fecha = new Date(data.fechaISO);
    if(isNaN(+fecha) || fecha < new Date()) throw new BadRequestException('fecha inválida o pasada');
    const list = this.listTurnos();
    const nuevo = { id: this.nextId(list), ...data };
    writeJSON(P.turnos, [...list, nuevo]);
    return nuevo;
  }

  // === Tratamientos (historial) ===
  listTratamientosByMascota(mascotaId:number){
    this.getMascota(mascotaId);
    return readJSON<Tratamiento[]>(P.tratamientos, []).filter(t=>t.mascotaId===mascotaId);
  }

  createTratamiento(data: Omit<Tratamiento,'id'>){
    this.getMascota(data.mascotaId);
    const list = readJSON<Tratamiento[]>(P.tratamientos, []);
    const nuevo = { id: this.nextId(list), ...data };
    writeJSON(P.tratamientos, [...list, nuevo]);
    return nuevo;
  }
  // === CHEQUEOS ANUALES ===
getClientesConChequeoPendiente() {
  const mascotas = this.listMascotas();
  const tratamientos = readJSON<Tratamiento[]>(P.tratamientos, []);
  const duenios = this.listDuenios();
  const hoy = new Date();

  // Agrupa el último tratamiento por mascota
  const ultimos = tratamientos.reduce((acc, t) => {
    if (!acc[t.mascotaId] || new Date(t.fechaISO) > new Date(acc[t.mascotaId].fechaISO)) {
      acc[t.mascotaId] = t;
    }
    return acc;
  }, {} as Record<number, Tratamiento>);

  // Busca las que pasaron 12 meses sin tratamiento
  const pendientes = mascotas.filter(m => {
    const ult = ultimos[m.id];
    if (!ult) return true; // nunca tuvo vacuna
    const unAnio = new Date(ult.fechaISO);
    unAnio.setFullYear(unAnio.getFullYear() + 1);
    return hoy > unAnio;
  });

  // Devuelve info combinada
  return pendientes.map(m => {
    const duenio = duenios.find(d => d.id === m.duenioId);
    return {
      duenio: duenio?.nombre,
      telefono: duenio?.telefono,
      mascota: m.nombre,
      especie: m.especie,
      ultimoTratamiento: ultimos[m.id]?.descripcion ?? 'Sin registros',
      fechaUltimaVisita: ultimos[m.id]?.fechaISO ?? 'Nunca',
    };
  });
}

}
