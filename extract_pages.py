import os

file_path = 'index.html'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

def get_lines(start, end):
    return "".join(lines[start-1:end])

# Create basic-electronics.html
head_content = get_lines(1, 46) + """
            font-family: 'Plus Jakarta Sans', 'Noto Sans Devanagari', sans-serif;
        }
        h1, h2, h3, h4, h5, h6 { font-family: 'Poppins', 'Noto Sans Devanagari', sans-serif; }
    </style>
</head>
<body class="bg-gray-50 text-gray-800 font-sans selection:bg-primary selection:text-white">
    <!-- Navigation -->
    <nav class="bg-white shadow-sm fixed w-full z-50 top-0 border-b border-gray-100">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="flex justify-between items-center h-16">
                <div class="flex items-center gap-3">
                    <a href="index.html" class="flex items-center gap-2 text-primary hover:text-primaryDark">
                        <i class="fas fa-arrow-left"></i> Back to Home
                    </a>
                </div>
            </div>
        </div>
    </nav>
    <div class="pt-16">
"""

electronics_html = get_lines(898, 1041)
nimi_html = get_lines(1042, 1148)
footer_html = get_lines(1149, 1194)

escape_html_js = """
        function escapeHtml(text) {
            return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        }
"""

js_mcq = """
    <script>
""" + escape_html_js + get_lines(1212, 1981) + """
    </script>
</body>
</html>
"""

js_nimi = """
    <script src="nimi/data/manifest.js"></script>
    <script>
""" + escape_html_js + get_lines(1985, 2305) + """
    </script>
</body>
</html>
"""

with open('basic-electronics.html', 'w', encoding='utf-8') as f:
    f.write(head_content + electronics_html + footer_html + js_mcq)

with open('nimi-question-bank.html', 'w', encoding='utf-8') as f:
    f.write(head_content.replace("Niraj ITI App - Electronic Mechanic NIMI Question Bank", "NIMI Question Bank - Niraj ITI") + nimi_html + footer_html + js_nimi)

new_index_html = get_lines(1, 897) + get_lines(1149, 1211) + get_lines(2306, len(lines))
new_index_html = new_index_html.replace('href="#electronics-mcq"', 'href="basic-electronics.html" target="_blank" rel="noopener noreferrer"')
new_index_html = new_index_html.replace('href="#nimi-bank"', 'href="nimi-question-bank.html" target="_blank" rel="noopener noreferrer"')

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(new_index_html)

print("Extraction complete!")
