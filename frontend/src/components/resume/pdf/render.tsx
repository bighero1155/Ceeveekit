import AtsPdf from '@/components/resume/pdf/ats';
import ClassicPdf from '@/components/resume/pdf/classic';
import CreativePdf from '@/components/resume/pdf/creative';
import MinimalPdf from '@/components/resume/pdf/minimal';
import ModernPdf from '@/components/resume/pdf/modern';
import ProfessionalPdf from '@/components/resume/pdf/professional';
import StudentPdf from '@/components/resume/pdf/student';
import { type PdfTemplateProps } from '@/components/resume/pdf/types';
import { pdfPageSize } from '@/lib/paper';
import { type ResumeDocumentData, type ResumeTemplate } from '@/types/resume';
import { Document, pdf } from '@react-pdf/renderer';
import { type ComponentType } from 'react';

const templates: Record<ResumeTemplate, ComponentType<PdfTemplateProps>> = {
    classic: ClassicPdf,
    modern: ModernPdf,
    minimal: MinimalPdf,
    ats: AtsPdf,
    professional: ProfessionalPdf,
    student: StudentPdf,
    creative: CreativePdf,
};

/** Builds the resume as a PDF file. Loaded on demand (see download-pdf.ts). */
export async function renderResumePdf(resume: ResumeDocumentData, photo: string | null): Promise<Blob> {
    const Template = templates[resume.template] ?? ClassicPdf;
    const name = resume.content.personal.full_name;

    return pdf(
        <Document title={resume.title} author={name || undefined} creator="Ceeveekit" producer="Ceeveekit">
            <Template content={resume.content} accent={resume.accent_color} photo={photo} size={pdfPageSize(resume.paper_size)} />
        </Document>,
    ).toBlob();
}
