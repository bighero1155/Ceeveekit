<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // a4, letter, folio (8.5 x 13 in) or legal (8.5 x 14 in). See Resume::PAPER_SIZES.
        Schema::table('resumes', function (Blueprint $table) {
            $table->string('paper_size', 10)->default('a4')->after('accent_color');
        });
        Schema::table('resume_versions', function (Blueprint $table) {
            $table->string('paper_size', 10)->default('a4')->after('accent_color');
        });
    }

    public function down(): void
    {
        Schema::table('resumes', fn (Blueprint $table) => $table->dropColumn('paper_size'));
        Schema::table('resume_versions', fn (Blueprint $table) => $table->dropColumn('paper_size'));
    }
};
