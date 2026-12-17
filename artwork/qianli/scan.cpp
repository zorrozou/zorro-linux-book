// Read the 1.85 GiB scan a single row at a time.
#include <cstdio>
#include <png.h>
int main() {
  FILE* source=std::fopen("wang.png","rb");
  if (!source) return 1;
  auto p=png_create_read_struct(PNG_LIBPNG_VER_STRING,nullptr,nullptr,nullptr);
  if (!p) return 1;
  auto info=png_create_info_struct(p);
  if (!info || setjmp(png_jmpbuf(p))) return 1;
  png_init_io(p,source);
  png_read_info(p,info);
  unsigned char row[153767*3];
  if (png_get_rowbytes(p,info)!=sizeof(row) || png_get_image_height(p,info)!=6110 ||
      png_get_color_type(p,info)!=PNG_COLOR_TYPE_RGB || png_get_interlace_type(p,info)) return 1;
  for (int y=0;y<6110;++y) {
    png_read_row(p,row,nullptr);
    if (std::fwrite(row,1,sizeof(row),stdout)!=sizeof(row)) return 1;
  }
  png_read_end(p,nullptr);
  png_destroy_read_struct(&p,&info,nullptr);
  std::fclose(source);
  return std::fflush(stdout)==0 ? 0 : 1;
}
