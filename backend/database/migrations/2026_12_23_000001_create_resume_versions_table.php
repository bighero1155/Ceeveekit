<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Earlier states of a resume, so a user can go back (see ResumeVersion).
        Schema::create('resume_versions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('resume_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->string('template', 32);
            $table->string('accent_color', 7);
            $table->json('content');
            // When the resume looked like this (its updated_at at the time).
            $table->timestamp('saved_at')->nullable();
            $table->timestamps();

            $table->index(['resume_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('resume_versions');
    }
};
