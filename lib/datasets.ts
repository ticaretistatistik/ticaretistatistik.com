import { readFileSync } from "fs";
import { join } from "path";

export interface StudyPoint {
  hours: number;
  final: number;
}

export interface StudyScatter {
  points: StudyPoint[];
  /** En küçük kareler doğrusu: final = intercept + slope * hours */
  slope: number;
  intercept: number;
  /** Pearson korelasyon katsayısı */
  r: number;
}

/**
 * public/datasets/ogrenci-notlari/ogrenci-notlari.csv dosyasından
 * çalışma saati ve final notu ilişkisini okur. Dosya yoksa null döner.
 */
export function getStudyScatter(): StudyScatter | null {
  try {
    const csv = readFileSync(
      join(process.cwd(), "public", "datasets", "ogrenci-notlari", "ogrenci-notlari.csv"),
      "utf8",
    );
    const [header, ...rows] = csv.trim().split(/\r?\n/);
    const columns = header.split(",");
    const hoursIndex = columns.indexOf("calisma_saati");
    const finalIndex = columns.indexOf("final");
    if (hoursIndex === -1 || finalIndex === -1) return null;

    const points = rows
      .map((row) => row.split(","))
      .map((cells) => ({ hours: Number(cells[hoursIndex]), final: Number(cells[finalIndex]) }))
      .filter((point) => Number.isFinite(point.hours) && Number.isFinite(point.final));

    if (points.length < 3) return null;

    const n = points.length;
    const meanX = points.reduce((sum, p) => sum + p.hours, 0) / n;
    const meanY = points.reduce((sum, p) => sum + p.final, 0) / n;
    let sxy = 0;
    let sxx = 0;
    let syy = 0;
    for (const p of points) {
      sxy += (p.hours - meanX) * (p.final - meanY);
      sxx += (p.hours - meanX) ** 2;
      syy += (p.final - meanY) ** 2;
    }
    const slope = sxy / sxx;
    return { points, slope, intercept: meanY - slope * meanX, r: sxy / Math.sqrt(sxx * syy) };
  } catch {
    return null;
  }
}
