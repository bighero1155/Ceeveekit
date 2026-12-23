<?php

namespace App\Http\Requests;

use App\Models\Resume;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Creating a resume. Everything is optional: with nothing, you get a blank
 * Classic resume; the "New resume" picker sends a template plus its
 * ready-to-edit example content.
 */
class StoreResumeRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'title' => ['nullable', 'string', 'max:255'],
            'template' => ['nullable', Rule::in(Resume::TEMPLATES)],
            'accent_color' => ['nullable', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'paper_size' => ['nullable', Rule::in(Resume::PAPER_SIZES)],
            // Same rules as saving, but only when content is sent at all.
            ...($this->has('content') ? UpdateResumeRequest::contentRules() : []),
        ];
    }

    public function messages(): array
    {
        return (new UpdateResumeRequest)->messages();
    }
}
