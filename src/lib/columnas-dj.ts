export interface ColumnaDJMeta {
  numero: number;
  descripcion: string;
  enBaseCalculo: boolean;
  enTopeSuma8a16: boolean;
}

export const MERCADOS = [
  { codigo: "AC", nombre: "Acciones" },
  { codigo: "CF", nombre: "Cuotas de Fondos Mutuos" },
  { codigo: "FI", nombre: "Fondos de Inversión" },
  { codigo: "RF", nombre: "Renta Fija" },
] as const;

export const TIPOS_DJ = [
  { codigo: "DJ1948", nombre: "DJ 1948 (Dividendos y Retiros)" },
  { codigo: "DJ1922", nombre: "DJ 1922 (Fondos de Inversión / Mutuos)" },
] as const;

export const COLUMNAS_DJ: ColumnaDJMeta[] = [
  { numero: 8,  descripcion: "Con crédito por IDPC generados a contar del 01.01.2017", enBaseCalculo: true, enTopeSuma8a16: true },
  { numero: 9,  descripcion: "Con crédito por IDPC acumulados hasta el 31.12.2016", enBaseCalculo: true, enTopeSuma8a16: true },
  { numero: 10, descripcion: "Con derecho a crédito por pago de IDPC voluntario", enBaseCalculo: true, enTopeSuma8a16: true },
  { numero: 11, descripcion: "Sin derecho a crédito", enBaseCalculo: true, enTopeSuma8a16: true },
  { numero: 12, descripcion: "Rentas provenientes del registro RAP y Diferencia Inicial ex Art. 14 TER A)", enBaseCalculo: true, enTopeSuma8a16: true },
  { numero: 13, descripcion: "Otras rentas percibidas Sin Prioridad en su orden de imputación", enBaseCalculo: true, enTopeSuma8a16: true },
  { numero: 14, descripcion: "Exceso Distribuciones Desproporcionadas (N°9 Art.14 A)", enBaseCalculo: true, enTopeSuma8a16: true },
  { numero: 15, descripcion: "Utilidades afectadas con impuesto sustitutivo al FUT (ISFUT) Ley N°20.780", enBaseCalculo: true, enTopeSuma8a16: true },
  { numero: 16, descripcion: "Rentas generadas hasta el 31.12.1983 (regla tope suma 8 al 16)", enBaseCalculo: true, enTopeSuma8a16: true },
  { numero: 17, descripcion: "Rentas Exentas de IGC (Art. 11, Ley 18.401), Afectas a Impuesto Adicional", enBaseCalculo: true, enTopeSuma8a16: false },
  { numero: 18, descripcion: "Rentas Exentas de Impuesto Global Complementario (IGC)", enBaseCalculo: true, enTopeSuma8a16: false },
  { numero: 19, descripcion: "Ingresos No Constitutivos de Renta (INR)", enBaseCalculo: true, enTopeSuma8a16: false },
  { numero: 20, descripcion: "No Sujetos a Restitución generados Hasta el 31.12.2019 Sin derecho", enBaseCalculo: false, enTopeSuma8a16: false },
  { numero: 21, descripcion: "No Sujetos a Restitución generados Hasta el 31.12.2019 Con derecho", enBaseCalculo: false, enTopeSuma8a16: false },
  { numero: 22, descripcion: "No Sujetos a Restitución generados a contar del 01.01.2020 Sin derecho", enBaseCalculo: false, enTopeSuma8a16: false },
  { numero: 23, descripcion: "No Sujetos a Restitución generados a contar del 01.01.2020 Con derecho", enBaseCalculo: false, enTopeSuma8a16: false },
  { numero: 24, descripcion: "Sujeto a restitución sin derecho (hasta 31.12.2019)", enBaseCalculo: false, enTopeSuma8a16: false },
  { numero: 25, descripcion: "Sujeto a restitución con derecho (hasta 31.12.2019)", enBaseCalculo: false, enTopeSuma8a16: false },
  { numero: 26, descripcion: "Sujeto a restitución sin derecho (desde 01.01.2020)", enBaseCalculo: false, enTopeSuma8a16: false },
  { numero: 27, descripcion: "Sujeto a restitución con derecho (desde 01.01.2020)", enBaseCalculo: false, enTopeSuma8a16: false },
  { numero: 28, descripcion: "Crédito por Impuesto Tasa Adicional ex Art. 21 LIR / IPE", enBaseCalculo: false, enTopeSuma8a16: false },
  { numero: 29, descripcion: "Asociados a Rentas Afectas, sin derecho a devolución", enBaseCalculo: false, enTopeSuma8a16: false },
  { numero: 30, descripcion: "Asociados a Rentas Afectas, con derecho a devolución", enBaseCalculo: false, enTopeSuma8a16: false },
  { numero: 31, descripcion: "Asociados a Rentas Exentas (Art. 11, Ley 18.401), sin derecho", enBaseCalculo: false, enTopeSuma8a16: false },
  { numero: 32, descripcion: "Asociados a Rentas Exentas (Art. 11, Ley 18.401), con derecho", enBaseCalculo: false, enTopeSuma8a16: false },
  { numero: 33, descripcion: "Crédito contra impuestos finales por IPE", enBaseCalculo: false, enTopeSuma8a16: false },
  { numero: 34, descripcion: "Devolución de capital Art. 17 N°7 LIR", enBaseCalculo: false, enTopeSuma8a16: false },
  { numero: 35, descripcion: "Crédito por impuesto pagado en el exterior (Art. 41 A)", enBaseCalculo: false, enTopeSuma8a16: false },
  { numero: 36, descripcion: "Otros créditos tributarios especiales DJ 1948 / DJ 1922", enBaseCalculo: false, enTopeSuma8a16: false },
  { numero: 37, descripcion: "Impuesto único o retención complementaria aplicable", enBaseCalculo: false, enTopeSuma8a16: false },
];

export const TODAS_LAS_COLUMNAS = COLUMNAS_DJ.map((c) => c.numero);
export const COLUMNAS_BASE_8_19 = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
export const COLUMNAS_TOPE_8_16 = [8, 9, 10, 11, 12, 13, 14, 15, 16];
