<?php

namespace App\Http\Requests;

use App\Models\Resume;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateResumeRequest extends FormRequest
{
    /** A built-in section name or "custom:<id>". Keep in sync with types/resume.ts. */
    public const SECTION_KEY = '/^(summary|experience|education|skills|projects|certifications|awards|languages|volunteering|references|custom:[\w-]{1,64})$/';

    /** The most one resume's content may take up. A long real one is under a tenth of this. */
    public const MAX_CONTENT_BYTES = 200_000;

    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('resume'));
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'template' => ['required', Rule::in(Resume::TEMPLATES)],
            'accent_color' => ['required', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'paper_size' => ['sometimes', Rule::in(Resume::PAPER_SIZES)],
            ...self::contentRules(),
        ];
    }

    /**
     * Rules for the resume content. Also used when creating a resume from a
     * ready-made starter (StoreResumeRequest).
     *
     * @return array<string, mixed>
     */
    public static function contentRules(): array
    {
        $text = ['nullable', 'string', 'max:255'];
        $longText = ['nullable', 'string', 'max:5000'];

        return [
            // Every field has its own limit, but all of them full would be megabytes.
            'content' => ['required', 'array', function (string $attribute, mixed $value, \Closure $fail) {
                if (strlen((string) json_encode($value, JSON_UNESCAPED_UNICODE)) > self::MAX_CONTENT_BYTES) {
                    $fail('This resume is too long to save. Shorten some descriptions or remove some entries.');
                }
            }],
            'content.personal' => ['required', 'array'],
            'content.personal.full_name' => $text,
            'content.personal.headline' => $text,
            'content.personal.email' => ['nullable', 'email', 'max:255'],
            'content.personal.phone' => $text,
            'content.personal.location' => $text,
            'content.personal.website' => $text,
            'content.personal.linkedin' => $text,
            // Only a link to a Google Drive file. Keep in sync with lib/drive.ts.
            'content.personal.photo_url' => [
                'nullable', 'string', 'max:500',
                'regex:~^https://drive\.google\.com/(?:file/(?:u/\d+/)?d/|(?:open|uc|thumbnail)\?(?:[^#]*&)?id=)[\w-]{10,}~',
            ],
            'content.personal.summary' => $longText,

            'content.experience' => ['present', 'array', 'max:30'],
            'content.experience.*.id' => ['required', 'string', 'max:64'],
            'content.experience.*.position' => $text,
            'content.experience.*.company' => $text,
            'content.experience.*.location' => $text,
            'content.experience.*.start_date' => $text,
            'content.experience.*.end_date' => $text,
            'content.experience.*.current' => ['boolean'],
            'content.experience.*.description' => $longText,

            'content.education' => ['present', 'array', 'max:20'],
            'content.education.*.id' => ['required', 'string', 'max:64'],
            'content.education.*.school' => $text,
            'content.education.*.degree' => $text,
            'content.education.*.field' => $text,
            'content.education.*.start_date' => $text,
            'content.education.*.end_date' => $text,
            'content.education.*.description' => $longText,

            'content.skills' => ['present', 'array', 'max:20'],
            'content.skills.*.id' => ['required', 'string', 'max:64'],
            'content.skills.*.name' => $text,
            'content.skills.*.items' => $text,

            'content.projects' => ['present', 'array', 'max:20'],
            'content.projects.*.id' => ['required', 'string', 'max:64'],
            'content.projects.*.name' => $text,
            'content.projects.*.url' => $text,
            'content.projects.*.description' => $longText,

            // Sections added later: older resumes may not have them yet.
            'content.certifications' => ['sometimes', 'array', 'max:30'],
            'content.certifications.*.id' => ['required', 'string', 'max:64'],
            'content.certifications.*.name' => $text,
            'content.certifications.*.issuer' => $text,
            'content.certifications.*.date' => $text,
            'content.certifications.*.url' => $text,

            'content.awards' => ['sometimes', 'array', 'max:30'],
            'content.awards.*.id' => ['required', 'string', 'max:64'],
            'content.awards.*.title' => $text,
            'content.awards.*.issuer' => $text,
            'content.awards.*.date' => $text,
            'content.awards.*.description' => $longText,

            'content.languages' => ['sometimes', 'array', 'max:20'],
            'content.languages.*.id' => ['required', 'string', 'max:64'],
            'content.languages.*.name' => $text,
            'content.languages.*.level' => $text,

            'content.volunteering' => ['sometimes', 'array', 'max:30'],
            'content.volunteering.*.id' => ['required', 'string', 'max:64'],
            'content.volunteering.*.position' => $text,
            'content.volunteering.*.company' => $text,
            'content.volunteering.*.location' => $text,
            'content.volunteering.*.start_date' => $text,
            'content.volunteering.*.end_date' => $text,
            'content.volunteering.*.current' => ['boolean'],
            'content.volunteering.*.description' => $longText,

            'content.references' => ['sometimes', 'array', 'max:10'],
            'content.references.*.id' => ['required', 'string', 'max:64'],
            'content.references.*.name' => $text,
            'content.references.*.position' => $text,
            'content.references.*.company' => $text,
            'content.references.*.email' => $text,
            'content.references.*.phone' => $text,

            'content.custom' => ['sometimes', 'array', 'max:10'],
            'content.custom.*.id' => ['required', 'string', 'max:64'],
            'content.custom.*.title' => $text,
            'content.custom.*.items' => ['present', 'array', 'max:30'],
            'content.custom.*.items.*.id' => ['required', 'string', 'max:64'],
            'content.custom.*.items.*.title' => $text,
            'content.custom.*.items.*.subtitle' => $text,
            'content.custom.*.items.*.date' => $text,
            'content.custom.*.items.*.description' => $longText,

            // Section order, hidden sections and renamed headings.
            'content.layout' => ['sometimes', 'array'],
            'content.layout.order' => ['sometimes', 'array', 'max:40'],
            'content.layout.order.*' => ['string', 'regex:'.self::SECTION_KEY],
            'content.layout.hidden' => ['sometimes', 'array', 'max:40'],
            'content.layout.hidden.*' => ['string', 'regex:'.self::SECTION_KEY],
            'content.layout.titles' => ['sometimes', 'array', 'max:40', function (string $attribute, mixed $value, \Closure $fail) {
                foreach (array_keys($value) as $key) {
                    if (! is_string($key) || ! preg_match(self::SECTION_KEY, $key)) {
                        $fail('The section headings are invalid.');

                        return;
                    }
                }
            }],
            'content.layout.titles.*' => ['nullable', 'string', 'max:100'],
        ];
    }

    /**
     * Only keep validated keys so arbitrary JSON can't be stored.
     *
     * @return array<string, mixed>
     */
    public function resumeAttributes(): array
    {
        return $this->safe()->only(['title', 'template', 'accent_color', 'paper_size', 'content']);
    }

    public function attributes(): array
    {
        return [
            'content.personal.email' => 'email',
            'content.personal.full_name' => 'full name',
            'content.personal.photo_url' => 'photo link',
        ];
    }

    public function messages(): array
    {
        return [
            'content.personal.photo_url.regex' => 'The photo must be a link to a Google Drive file.',
        ];
    }
}
